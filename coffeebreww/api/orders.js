import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return res.status(503).json({ ok: false, error: 'DATABASE_URL belum diatur' });
  }
  const sql = neon(url);

  try {
    if (req.method === 'GET') {
      const orders = await sql`
        SELECT
          o.id, o.order_code, o.customer_name, o.customer_nim, o.order_mode,
          o.delivery_address, o.notes, o.promo_code,
          o.subtotal, o.delivery_fee, o.discount, o.grand_total, o.status,
          TO_CHAR(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS created_label,
          COALESCE(
            json_agg(
              json_build_object(
                'menu_item_id', oi.menu_item_id,
                'name', oi.item_name,
                'size', oi.size,
                'qty', oi.qty,
                'unitPrice', oi.unit_price
              ) ORDER BY oi.id ASC
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.id
        GROUP BY o.id
        ORDER BY o.created_at DESC
        LIMIT 50
      `;
      return res.status(200).json({ ok: true, configured: true, orders });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      if (!Array.isArray(b.items) || b.items.length === 0) {
        return res.status(400).json({ ok: false, error: 'Keranjang pesanan kosong.' });
      }
      const itemsJson = JSON.stringify(b.items);
      const rows = await sql`
        WITH inserted_order AS (
          INSERT INTO orders (
            order_code, customer_name, customer_nim, order_mode,
            delivery_address, notes, promo_code,
            subtotal, delivery_fee, discount, grand_total, status
          )
          VALUES (
            ${b.orderId}, ${b.customerName}, ${b.customerNim}, ${b.mode},
            ${b.address || ''}, ${b.notes || ''}, ${b.promoCode || ''},
            ${Number(b.subtotal) || 0}, ${Number(b.deliveryFee) || 0},
            ${Number(b.discount) || 0}, ${Number(b.grandTotal) || 0},
            ${b.status || 'Preparing'}
          )
          RETURNING id, order_code, TO_CHAR(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS created_label
        ),
        inserted_items AS (
          INSERT INTO order_items (order_id, menu_item_id, item_name, size, qty, unit_price)
          SELECT io.id, x.id, x.name, x.size, x.qty, x."unitPrice"
          FROM inserted_order io
          CROSS JOIN jsonb_to_recordset(${itemsJson}::jsonb) AS x(id text, name text, size text, qty int, "unitPrice" int)
          RETURNING id
        )
        SELECT io.id, io.order_code, io.created_label FROM inserted_order io
      `;
      return res.status(201).json({ ok: true, order: rows[0] });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
