import { auditResponse } from '../src/audit-meta.mjs';
import { requireDevice } from '../src/device-guard.mjs';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

let db;
let verifyLogin;

export default async function handler(req, res) {
  auditResponse(req,res,'announcements');
  res.setHeader('Cache-Control', 'no-store');
  const reject = (status, reason) => {
    console.warn('announcement_access_denied', reason);
    return res.status(status).json({ error: reason });
  };
  const authorization = req.headers?.authorization;
  if (typeof authorization !== 'string') return reject(401, 'login_required');
  try {
    verifyLogin ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verifyLogin(authorization);
    if (!user) return reject(401, 'login_required');
    if (Object.keys(req.query ?? {}).length) return reject(400, 'query_not_allowed');
    if (req.method !== 'GET') return reject(403, 'announcement_read_only');
    db ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    if (!await requireDevice(db,user,req,'/api/announcements')) return reject(403,'device_proof_required');
    const { data, error } = await db.from('announcements').select('id,title,content').order('id');
    if (error) return reject(503, 'storage_unavailable');
    return res.status(200).json({ announcements: data.map(row => ({
      id: row.id, title: row.title, body: row.content
    })) });
  } catch {
    return reject(503, 'service_unavailable');
  }
}
