import { auditResponse } from '../src/audit-meta.mjs';
import { requireDevice } from '../src/device-guard.mjs';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

let verifyLogin;
let db;

export default async function handler(req, res) {
  auditResponse(req,res,'notes');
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

  const reject = (status, reason, error) => {
    console.warn('note_access_denied', reason);
    return res.status(status).json({ error, reasonCode: reason });
  };
  // noteId is supplied by the existing Vercel path rewrite.
  // Never select a different owner, zone or function using query parameters.
  if (Object.keys(req.query ?? {}).some(key => key !== 'noteId')) {
    console.warn('stage12_route_shape', JSON.stringify({keyCount:Object.keys(req.query??{}).length,hasNoteId:Object.hasOwn(req.query??{},'noteId'),hasId:Object.hasOwn(req.query??{},'id')}));
    return reject(403, 'query_not_allowed', '허용되지 않은 요청');
  }
  const id = req.query?.noteId;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (id !== undefined && (typeof id !== 'string' || !uuid.test(id))) {
    return res.status(400).json({ error: '잘못된 메모 ID' });
  }
  const allowed = id === undefined ? ['GET', 'POST'] : ['GET', 'PUT', 'DELETE'];
  if (!allowed.includes(req.method)) {
    res.setHeader('Allow', allowed.join(', '));
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const output = row => ({ id: row.id, title: row.title, body: row.content });

  try {
    db ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    if (!await requireDevice(db,user,req,id === undefined ? '/api/notes' : '/api/notes/' + id)) return reject(403,'device_proof_required','기기 승인 및 요청 서명이 필요합니다.');
    const table = db.from('notes');
    if (req.method === 'GET' && id === undefined) {
      const { data, error } = await table.select('id,title,content')
        .eq('owner_id', user.userId).order('id');
      if (error) throw error;
      return res.status(200).json({ notes: data.map(output) });
    }
    // Restrict each operation to the verified identity, including judge identities.
    if (req.method === 'GET') {
      const { data, error } = await table.select('id,title,content').eq('id', id).eq('owner_id', user.userId).maybeSingle();
      if (error) throw error;
      return data ? res.status(200).json(output(data)) : reject(404, 'note_not_found_or_not_owned', '메모 없음');
    }
    if (req.method === 'DELETE') {
      const { data, error } = await table.delete().eq('id', id).eq('owner_id', user.userId).select('id').maybeSingle();
      if (error) throw error;
      return data ? res.status(200).json({ id: data.id }) : reject(404, 'note_not_found_or_not_owned', '메모 없음');
    }
    let input = req.body;
    if (typeof input === 'string') {
      try { input = JSON.parse(input); } catch { return res.status(400).json({ error: '잘못된 JSON' }); }
    }
    if (input && typeof input === 'object'
        && Object.keys(input).some(key => !['title', 'body', ...(req.method === 'POST' ? ['id'] : [])].includes(key))) {
      return reject(403, 'field_not_allowed', '허용되지 않은 자료 변경 요청');
    }
    if (!input || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200
        || typeof input.body !== 'string' || input.body.length > 10000) {
      return res.status(400).json({ error: '제목과 본문을 확인하세요.' });
    }
    if (req.method === 'POST') {
      const noteId = input.id === undefined ? crypto.randomUUID() : input.id;
      if (typeof noteId !== 'string' || !uuid.test(noteId)) return res.status(400).json({ error: '잘못된 메모 ID' });
      const { data, error } = await table.insert({
        id: noteId, title: input.title, content: input.body, owner_id: user.userId
      }).select('id').single();
      if (error?.code === '23505') return res.status(409).json({ error: '이미 존재하는 메모 ID' });
      if (error) throw error;
      return res.status(201).json({ id: data.id });
    }
    const { data, error } = await table.update({ title: input.title, content: input.body })
      .eq('id', id).eq('owner_id', user.userId).select('id,title,content').maybeSingle();
    if (error) throw error;
    return data ? res.status(200).json(output(data)) : reject(404, 'note_not_found_or_not_owned', '메모 없음');
  } catch {
    return res.status(503).json({ error: '자료 처리 실패' });
  }
}
