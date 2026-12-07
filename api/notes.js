import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const db = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SECRET_KEY,
      { auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }}
    );

    const { data, error } = await db
      .from('notes')
      .select('title, content')
      .order('id');

    if (error) throw new Error('Database request failed');

    return res.status(200).json({
      sampleMarker: 'SAMPLE_NOTE_1',
      notes: data
    });
  } catch {
    return res.status(503).json({ error: '자료 조회 실패' });
  }
}
