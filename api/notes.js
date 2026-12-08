import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

let verifyLogin;
let db;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const authorization = req.headers?.authorization;
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ error: '로그인이 필요합니다.' });
  }

  let user;
  try {
    verifyLogin ??= createLoginVerifier({
      config,
      supabaseSecretKey: process.env.SUPABASE_SECRET_KEY
    });
    user = await verifyLogin(authorization);
  } catch {
    return res.status(503).json({ error: '인증 서비스 설정 오류' });
  }
  if (!user) return res.status(401).json({ error: '유효하지 않은 로그인 토큰입니다.' });

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    db ??= createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SECRET_KEY,
      { auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }}
    );
    const { data, error } = await db.from('notes').select('title, content').order('id');
    if (error) throw new Error('Database request failed');
    return res.status(200).json({
      sampleMarker: config.sampleMarker,
      notes: data
    });
  } catch {
    return res.status(503).json({ error: '자료 조회 실패' });
  }
}
