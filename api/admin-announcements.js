import { auditResponse } from '../src/audit-meta.mjs';
import { requireDevice } from '../src/device-guard.mjs';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

let db;
let verifyLogin;
export default async function handler(req, res) {
  auditResponse(req,res,'admin-announcements');
  res.setHeader('Cache-Control', 'no-store');
  const reject = (status, reason) => {
    console.warn('announcement_admin_denied', reason);
    return res.status(status).json({ error: reason });
  };
  try {
    verifyLogin ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verifyLogin(req.headers?.authorization);
    if (!user) return reject(401, 'login_required');
    if (user.kind !== 'student') return reject(403, 'instructor_required');
    db ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const { data: account, error: accountError } = await db.auth.admin.getUserById(user.userId);
    if (accountError || account?.user?.id !== user.userId
        || account.user.app_metadata?.role !== 'instructor') {
      return reject(403, 'instructor_required');
    }
    if (Object.keys(req.query ?? {}).length) return reject(400, 'query_not_allowed');
    if (req.method !== 'PUT') return reject(405, 'method_not_allowed');
    let input = req.body;
    if (typeof input === 'string') {
      try { input = JSON.parse(input); } catch { return reject(400, 'invalid_json'); }
    }
    if (!input || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(input.id ?? '')
        || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200
        || typeof input.body !== 'string' || input.body.length > 10000
        || Object.keys(input).some(key => !['id', 'title', 'body'].includes(key))) {
      return reject(400, 'invalid_input');
    }
    if (!await requireDevice(db,user,req,'/api/admin-announcements')) return reject(403,'device_proof_required');
    const { data, error } = await db.from('announcements')
      .update({ title: input.title, content: input.body, updated_at: new Date().toISOString() })
      .eq('id', input.id).select('id,title,content').maybeSingle();
    if (error) return reject(503, 'storage_unavailable');
    if (!data) return reject(404, 'announcement_not_found');
    return res.status(200).json({ id: data.id, title: data.title, body: data.content });
  } catch {
    return reject(503, 'service_unavailable');
  }
}
