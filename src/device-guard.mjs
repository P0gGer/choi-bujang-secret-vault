import { createHash, createPublicKey, verify } from 'node:crypto';
import { canonicalJson, proofMessage } from '../public/device-proof.mjs';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sha = value => createHash('sha256').update(value).digest('hex');
export function normalizePublicKey(value) {
  if (!value || value.kty !== 'EC' || value.crv !== 'P-256'
      || typeof value.x !== 'string' || typeof value.y !== 'string'
      || !/^[A-Za-z0-9_-]{43}$/.test(value.x) || !/^[A-Za-z0-9_-]{43}$/.test(value.y)
      || Object.hasOwn(value, 'd')) throw new Error('invalid_public_key');
  const jwk = {kty:'EC', crv:'P-256', x:value.x, y:value.y};
  createPublicKey({key:jwk,format:'jwk'});
  return jwk;
}
export function verifyProof({ req, path, device, now = Date.now() }) {
  const id = req.headers?.['x-device-id'];
  const timestamp = req.headers?.['x-device-time'];
  const nonce = req.headers?.['x-device-nonce'];
  const signature = req.headers?.['x-device-signature'];
  const authorization = req.headers?.authorization;
  if (typeof id !== 'string' || !UUID.test(id) || device?.id !== id
      || device.status !== 'approved' || !device.approved_at
      || !(Date.parse(device.expires_at) > now)
      || typeof timestamp !== 'string' || !/^\d{13}$/.test(timestamp)
      || Math.abs(now-Number(timestamp)) > 60_000
      || typeof nonce !== 'string' || !UUID.test(nonce)
      || typeof signature !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(signature)
      || typeof authorization !== 'string') return false;
  try {
    let body = req.body;
    if (typeof body === 'string') body = body.trim() ? JSON.parse(body) : null;
    if (['GET','DELETE'].includes(req.method)) {
      if (body != null && !(typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0)) return false;
      body = null;
    }
    const message = proofMessage({deviceId:id, method:req.method, path, timestamp, nonce,
      tokenHash:sha(authorization), bodyHash:sha(canonicalJson(body))});
    return verify('sha256', Buffer.from(message), {key:createPublicKey({key:normalizePublicKey(device.public_jwk),format:'jwk'}),dsaEncoding:'ieee-p1363'}, Buffer.from(signature,'base64url'));
  } catch { return false; }
}

export async function requireDevice(db, user, req, path) {
  const id = req.headers?.['x-device-id'];
  if (typeof id !== 'string' || !UUID.test(id)) return false;
  const {data:device,error} = await db.from('stage11_devices')
    .select('id,owner_id,public_jwk,status,approved_at,expires_at').eq('id',id).eq('owner_id',user.userId).maybeSingle();
  if (error) throw error;
  if (!device || device.owner_id !== user.userId || !verifyProof({req,path,device})) return false;
  // The unique pair is consumed before the protected operation; concurrent replay fails.
  const result = await db.from('stage11_request_nonces').insert({device_id:id,nonce:req.headers['x-device-nonce']});
  if (result.error?.code === '23505') return false;
  if (result.error) throw result.error;
  return true;
}
