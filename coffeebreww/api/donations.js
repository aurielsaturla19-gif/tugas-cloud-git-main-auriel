import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const url = process.env.DATABASE_URL;
  if (!url) return res.status(503).json({ ok: false, error: 'DATABASE_URL belum diatur' });
  try {
    const sql = neon(url);
    const b = req.body || {};
    const rows = await sql`
      INSERT INTO donations (donor_name, donor_nim, amount)
      VALUES (${b.name || 'Auriel Saturlah'}, ${b.nim || '241011700417'}, ${Number(b.amount) || 0})
      RETURNING id, created_at
    `;
    return res.status(201).json({ ok: true, donation: rows[0] });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
