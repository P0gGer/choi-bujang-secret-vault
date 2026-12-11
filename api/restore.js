import { auditResponse } from '../src/audit-meta.mjs';
import { requireDevice } from '../src/device-guard.mjs';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

const TARGET = '00000000-0000-4000-8000-000000000005';
let db;
let verifyLogin;

export default async function handler(req, res) {
  auditResponse(req,res,'restore');
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, reason) => {
    console.warn('restore_denied', reason);
    return res.status(status).json({ error: reason });
  };
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(405, 'method_not_allowed');
  }
  if (typeof req.headers?.authorization !== 'string') return fail(401, 'login_required');
  try {
    verifyLogin ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verifyLogin(req.headers.authorization);
    if (!user) return fail(401, 'login_required');
    if (Object.keys(req.query ?? {}).length) return fail(400, 'query_not_allowed');
    let input = req.body;
    if (typeof input === 'string') {
      try { input = input.trim() ? JSON.parse(input) : {}; }
      catch { return fail(400, 'invalid_json'); }
    }
    input ??= {};
    if (typeof input !== 'object' || Array.isArray(input)
        || Object.keys(input).some(key => key !== 'id')
        || (Object.hasOwn(input, 'id') && input.id !== TARGET)) {
      return fail(403, 'restore_target_not_allowed');
    }
    db ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    if (!await requireDevice(db,user,req,'/api/restore')) return fail(403,'device_proof_required');
    // The stored backup owner must match the cryptographically verified caller.
    // No user-controlled owner, content, hash, or replacement policy is accepted.
    const { data, error } = await db.rpc('stage10_restore_b', {
      p_owner: user.userId, p_id: TARGET
    });
    if (error) return fail(503, 'restore_integrity_or_storage_error');
    if (data !== true) return fail(403, 'restore_target_not_owned');
    console.info('restore_completed', 'verified_single_backup');
    return res.status(200).json({ restored: true, id: TARGET });
  } catch {
    return fail(503, 'restore_unavailable');
  }
}
