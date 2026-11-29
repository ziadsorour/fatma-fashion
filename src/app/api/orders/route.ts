import { NextRequest, NextResponse } from 'next/server';
import { db, getSqlite } from '@/lib/db';
import { generateOrderNumber, generateId } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const body: any = await request.json();
    const { items, customer, shippingMethod, paymentMethod, couponCode, notes } = body;

    if (!items?.length || !customer?.fullName || !customer?.phone || !customer?.governorate || !customer?.address) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const sqlite = getSqlite();

    // 1. Validate stock and calculate prices server-side
    let subtotal = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const variant = await sqlite.prepare(
        'SELECT pv.*, p.name_ar, p.name_en, p.price as product_price, p.sale_price, p.sku as product_sku FROM product_variants pv JOIN products p ON p.id = pv.product_id WHERE pv.id = ? AND pv.is_active = 1'
      ).get(item.variantId);

      if (!variant) {
        throw new Error(`Variant ${item.variantId} not found`);
      }

      const available = variant.quantity_on_hand - variant.quantity_reserved;
      if (available < item.quantity) {
        throw new Error(`Insufficient stock for ${variant.name_en} (${variant.size}/${variant.color_name_en}). Available: ${available}`);
      }

      const unitPrice = variant.price_override || variant.sale_price || variant.product_price;
      const itemTotal = unitPrice * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        id: generateId(),
        productId: variant.product_id,
        variantId: variant.id,
        productNameSnapshot: `${variant.name_en} / ${variant.name_ar}`,
        skuSnapshot: variant.sku || variant.product_sku,
        variantInfoSnapshot: JSON.stringify({ size: variant.size, color: variant.color_name_en, colorAr: variant.color_name_ar }),
        unitPrice,
        discount: 0,
        quantity: item.quantity,
        total: itemTotal,
      });
    }

    // 2. Validate and apply coupon
    let discountAmount = 0;
    let couponId = null;
    const now = Date.now();
    if (couponCode) {
      const coupon = await sqlite.prepare(
        "SELECT * FROM coupons WHERE code = ? AND is_active = 1 AND (start_date IS NULL OR start_date <= ?) AND (end_date IS NULL OR end_date >= ?)"
      ).get(couponCode, now, now);

      if (coupon) {
        if (coupon.total_limit && coupon.usage_count >= coupon.total_limit) {
          // Coupon exhausted, skip silently
        } else if (coupon.min_order_value && subtotal < coupon.min_order_value) {
          // Below minimum, skip
        } else {
          couponId = coupon.id;
          if (coupon.type === 'percentage') {
            discountAmount = Math.round(subtotal * coupon.value / 100);
            if (coupon.max_discount && discountAmount > coupon.max_discount) {
              discountAmount = coupon.max_discount;
            }
          } else if (coupon.type === 'fixed') {
            discountAmount = coupon.value;
          }
        }
      }
    }

    // 3. Calculate shipping
    let shippingFee = 0;
    const zone = await sqlite.prepare(
      "SELECT * FROM shipping_zones WHERE governorates LIKE ? AND is_active = 1 LIMIT 1"
    ).get(`%${customer.governorate}%`);

    if (zone) {
      shippingFee = zone.shipping_fee;
      if (zone.free_shipping_threshold && (subtotal - discountAmount) >= zone.free_shipping_threshold) {
        shippingFee = 0;
      }
    } else {
      shippingFee = 6000; // Default 60 EGP
    }

    // Free shipping coupon
    if (couponId) {
      const coupon = await sqlite.prepare("SELECT type FROM coupons WHERE id = ?").get(couponId);
      if (coupon?.type === 'free_shipping') {
        shippingFee = 0;
        discountAmount = 0;
      }
    }

    const total = subtotal - discountAmount + shippingFee;

    // 4. Create order + items + reservations + history in one atomic batch
    const orderId = generateId();
    const orderNumber = generateOrderNumber();

    const statements: { sql: string; params: any[] }[] = [];

    statements.push({
      sql: `
        INSERT INTO orders (id, order_number, user_id, guest_email, guest_phone, status, payment_status, payment_method,
          subtotal, discount_amount, shipping_fee, tax_amount, total, coupon_id,
          customer_name, customer_phone, customer_email, shipping_governorate, shipping_city, shipping_address,
          shipping_building, shipping_instructions, shipping_method, customer_notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'pending', 'pending', ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      params: [
        orderId, orderNumber, null, customer.email || null, customer.phone,
        paymentMethod || 'cod',
        subtotal, discountAmount, shippingFee, total, couponId,
        customer.fullName, customer.phone, customer.email || null,
        customer.governorate, customer.city || '', customer.address,
        customer.building || '', customer.deliveryInstructions || '',
        shippingMethod || 'standard', notes || '', now, now
      ],
    });

    for (const item of orderItems) {
      statements.push({
        sql: `
          INSERT INTO order_items (id, order_id, product_id, variant_id, product_name_snapshot, sku_snapshot,
            variant_info_snapshot, unit_price, discount, quantity, total, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        params: [item.id, orderId, item.productId, item.variantId, item.productNameSnapshot, item.skuSnapshot,
          item.variantInfoSnapshot, item.unitPrice, item.discount, item.quantity, item.total, now],
      });
    }

    // Conditional stock reservations: only apply if enough stock is still free
    const reservationIndexes: number[] = [];
    for (const item of items) {
      reservationIndexes.push(statements.length);
      statements.push({
        sql: 'UPDATE product_variants SET quantity_reserved = quantity_reserved + ? WHERE id = ? AND quantity_on_hand - quantity_reserved >= ?',
        params: [item.quantity, item.variantId, item.quantity],
      });
      statements.push({
        sql: `
          INSERT INTO inventory_movements (id, variant_id, type, quantity, reference_type, reference_id, notes, created_at)
          VALUES (?, ?, 'reservation', ?, 'order', ?, 'Stock reserved for order', ?)
        `,
        params: [generateId(), item.variantId, -item.quantity, orderId, now],
      });
    }

    statements.push({
      sql: `
        INSERT INTO order_status_history (id, order_id, old_status, new_status, reason, created_at)
        VALUES (?, ?, NULL, 'pending', 'Order placed', ?)
      `,
      params: [generateId(), orderId, now],
    });

    if (couponId) {
      statements.push({
        sql: 'UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?',
        params: [couponId],
      });
      statements.push({
        sql: `
          INSERT INTO coupon_redemptions (id, coupon_id, order_id, discount_amount, created_at)
          VALUES (?, ?, ?, ?, ?)
        `,
        params: [generateId(), couponId, orderId, discountAmount, now],
      });
    }

    const results = await sqlite.batch(statements);

    // Verify every conditional reservation actually applied
    const failed = reservationIndexes.some((idx) => (results[idx]?.meta?.changes ?? 0) < 1);
    if (failed) {
      // Compensate: roll back the order we just created
      await sqlite.batch([
        { sql: 'DELETE FROM order_items WHERE order_id = ?', params: [orderId] },
        { sql: 'DELETE FROM order_status_history WHERE order_id = ?', params: [orderId] },
        { sql: 'DELETE FROM inventory_movements WHERE reference_type = ? AND reference_id = ?', params: ['order', orderId] },
        { sql: 'DELETE FROM coupon_redemptions WHERE order_id = ?', params: [orderId] },
        { sql: 'DELETE FROM orders WHERE id = ?', params: [orderId] },
        ...items.map((item: any) => ({
          sql: 'UPDATE product_variants SET quantity_reserved = MAX(0, quantity_reserved - ?) WHERE id = ?',
          params: [item.quantity, item.variantId],
        })),
      ]);
      throw new Error('Some items went out of stock while placing the order. Please try again.');
    }

    return NextResponse.json({
      success: true,
      order: {
        orderId,
        orderNumber,
        subtotal,
        discountAmount,
        shippingFee,
        total,
        paymentMethod: paymentMethod || 'cod',
      },
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create order' }, { status: 400 });
  }
}
