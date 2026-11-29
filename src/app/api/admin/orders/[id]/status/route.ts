import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateId } from '@/lib/utils';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { status, reason } = await request.json();
    const sqlite = (db as any).$client;

    const order = await sqlite.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const now = Date.now();

    const statements: { sql: string; params: any[] }[] = [];

    // Update order status
    statements.push({ sql: 'UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', params: [status, now, id] });

    // Record status history
    statements.push({
      sql: `
        INSERT INTO order_status_history (id, order_id, old_status, new_status, reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      params: [generateId(), id, order.status, status, reason || `Status changed to ${status}`, now],
    });

    // Handle cancellation - restore stock
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const items = await sqlite.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
      for (const item of items) {
        statements.push({ sql: 'UPDATE product_variants SET quantity_reserved = MAX(0, quantity_reserved - ?) WHERE id = ?', params: [item.quantity, item.variant_id] });
        statements.push({
          sql: `
            INSERT INTO inventory_movements (id, variant_id, type, quantity, reference_type, reference_id, notes, created_at)
            VALUES (?, ?, 'release', ?, 'order', ?, 'Stock released - order cancelled', ?)
          `,
          params: [generateId(), item.variant_id, item.quantity, id, now],
        });
      }
    }

    // Handle delivery - deduct from on_hand, release reservation
    if (status === 'delivered' && order.status !== 'delivered') {
      const items = await sqlite.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
      for (const item of items) {
        statements.push({ sql: 'UPDATE product_variants SET quantity_on_hand = MAX(0, quantity_on_hand - ?), quantity_reserved = MAX(0, quantity_reserved - ?) WHERE id = ?', params: [item.quantity, item.quantity, item.variant_id] });
        statements.push({
          sql: `
            INSERT INTO inventory_movements (id, variant_id, type, quantity, reference_type, reference_id, notes, created_at)
            VALUES (?, ?, 'sale', ?, 'order', ?, 'Stock sold - order delivered', ?)
          `,
          params: [generateId(), item.variant_id, -item.quantity, id, now],
        });
      }
      // Update payment status for COD
      if (order.payment_method === 'cod') {
        statements.push({ sql: "UPDATE orders SET payment_status = 'paid' WHERE id = ?", params: [id] });
      }
    }

    await sqlite.batch(statements);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
