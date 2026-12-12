import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return res.status(200).json({ connected: false, configured: false, message: 'DATABASE_URL belum diatur' });
  }
  try {
    const sql = neon(url);
    const rows = await sql`SELECT current_database() AS db_name, NOW() AS server_time`;
    return res.status(200).json({
      connected: true,
      configured: true,
      database: rows[0]?.db_name,
      serverTime: rows[0]?.server_time,
    });
  } catch (err) {
    return res.status(500).json({ connected: false, configured: true, error: err.message });
  }
}
