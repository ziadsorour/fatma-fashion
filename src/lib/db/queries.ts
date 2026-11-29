import { db } from '@/lib/db';
import { sql, type SQL } from 'drizzle-orm';

export interface ProductListItem {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: number;
  salePrice: number | null;
  status: string;
  isFeatured: number;
  isBestseller: number;
  categoryId: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  createdAt: number;
  firstVariantId: string | null;
  firstVariantSize: string | null;
  firstVariantColor: string | null;
  firstVariantColorAr: string | null;
  firstVariantColorHex: string | null;
  firstVariantSku: string | null;
  firstVariantStock: number;
  lowStock: boolean;
  outOfStock: boolean;
}

export async function getPublishedProducts(options?: {
  limit?: number;
  offset?: number;
  categorySlug?: string;
  featured?: boolean;
  bestseller?: boolean;
  search?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colors?: string[];
}): Promise<ProductListItem[]> {
  const limit = options?.limit || 20;
  const offset = options?.offset || 0;
  const sort = options?.sort || 'newest';

  let orderBy = sql`p.created_at DESC`;
  if (sort === 'price_asc') orderBy = sql`p.price ASC`;
  else if (sort === 'price_desc') orderBy = sql`p.price DESC`;
  else if (sort === 'name_asc') orderBy = sql`p.name_en ASC`;

  const conditions: SQL[] = [sql`p.status = 'published'`];

  if (options?.categorySlug) {
    conditions.push(sql`c.slug = ${options.categorySlug}`);
  }
  if (options?.featured) {
    conditions.push(sql`p.is_featured = 1`);
  }
  if (options?.bestseller) {
    conditions.push(sql`p.is_bestseller = 1`);
  }
  if (options?.search) {
    const q = `%${options.search}%`;
    conditions.push(sql`(p.name_en LIKE ${q} OR p.name_ar LIKE ${q} OR p.sku LIKE ${q})`);
  }
  if (options?.minPrice) {
    conditions.push(sql`COALESCE(p.sale_price, p.price) >= ${options.minPrice}`);
  }
  if (options?.maxPrice) {
    conditions.push(sql`COALESCE(p.sale_price, p.price) <= ${options.maxPrice}`);
  }

  const where = sql.join(conditions, sql` AND `);

  const query = sql`
    SELECT
      p.id, p.slug, p.name_ar as nameAr, p.name_en as nameEn,
      p.price, p.sale_price as salePrice, p.status,
      p.is_featured as isFeatured, p.is_bestseller as isBestseller,
      p.category_id as categoryId, p.created_at as createdAt,
      (SELECT url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, display_order ASC LIMIT 1) as imageUrl,
      (SELECT alt_text_en FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, display_order ASC LIMIT 1) as imageAlt,
      (SELECT id FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantId,
      (SELECT size FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantSize,
      (SELECT color_name_en FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantColor,
      (SELECT color_name_ar FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantColorAr,
      (SELECT color_hex FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantColorHex,
      (SELECT sku FROM product_variants WHERE product_id = p.id AND is_active = 1 ORDER BY size ASC LIMIT 1) as firstVariantSku,
      COALESCE(total_stock.total_available, 0) as firstVariantStock,
      CASE WHEN COALESCE(total_stock.total_available, 0) > 0 AND COALESCE(total_stock.total_available, 0) <= 5 THEN 1 ELSE 0 END as lowStock,
      CASE WHEN COALESCE(total_stock.total_available, 0) <= 0 THEN 1 ELSE 0 END as outOfStock
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN (
      SELECT product_id, SUM(quantity_on_hand - quantity_reserved) as total_available
      FROM product_variants WHERE is_active = 1
      GROUP BY product_id
    ) total_stock ON total_stock.product_id = p.id
    WHERE ${where}
    GROUP BY p.id
    ORDER BY ${orderBy}
    LIMIT ${limit} OFFSET ${offset}
  `;

  try {
    const rows = await db.all<any>(query);
    return rows.map((r: any) => ({
      ...r,
      lowStock: !!r.lowStock,
      outOfStock: !!r.outOfStock,
    }));
  } catch (e) {
    console.error('Error fetching products:', e);
    return [];
  }
}

export async function getProductCount(options?: { categorySlug?: string; search?: string }): Promise<number> {
  const conditions: SQL[] = [sql`status = 'published'`];
  if (options?.search) {
    const q = `%${options.search}%`;
    conditions.push(sql`(name_en LIKE ${q} OR name_ar LIKE ${q})`);
  }
  const where = sql.join(conditions, sql` AND `);
  try {
    const row = await db.get<{ count: number }>(sql`SELECT COUNT(DISTINCT id) as count FROM products WHERE ${where}`);
    return row?.count || 0;
  } catch {
    return 0;
  }
}

export async function getProductBySlug(slug: string) {
  try {
    const product = await db.get<any>(sql`
      SELECT p.*, c.name_ar as category_name_ar, c.name_en as category_name_en, c.slug as category_slug
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.slug = ${slug} AND p.status = 'published'
    `);
    if (!product) return null;

    const images = await db.all<any>(
      sql`SELECT * FROM product_images WHERE product_id = ${product.id} ORDER BY display_order ASC`
    );

    const variants = await db.all<any>(
      sql`SELECT *, (quantity_on_hand - quantity_reserved) as available FROM product_variants WHERE product_id = ${product.id} AND is_active = 1 ORDER BY size ASC, color_name_en ASC`
    );

    return { ...product, images, variants };
  } catch (e) {
    console.error('Error fetching product:', e);
    return null;
  }
}

export async function getCategories() {
  try {
    return await db.all<any>(
      sql`SELECT * FROM categories WHERE is_visible = 1 ORDER BY display_order ASC`
    );
  } catch {
    return [];
  }
}

export async function getCmsSections(page: string = 'homepage') {
  try {
    return await db.all<any>(
      sql`SELECT * FROM cms_sections WHERE page = ${page} AND is_visible = 1 ORDER BY display_order ASC`
    );
  } catch {
    return [];
  }
}

export async function getCmsPage(slug: string) {
  try {
    return await db.get<any>(
      sql`SELECT * FROM cms_pages WHERE slug = ${slug} AND is_published = 1`
    );
  } catch {
    return null;
  }
}
