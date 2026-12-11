import { auditResponse } from '../src/audit-meta.mjs';
import {createClient} from '@supabase/supabase-js';
import {createLoginVerifier} from '../src/verify-login.mjs';
import {UUID,normalizePublicKey} from '../src/device-guard.mjs';
import config from '../aleph.config.json' with {type:'json'};
let db, verifyLogin;
export default async function handler(req,res) {
  auditResponse(req,res,'device');
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).json({error:'method_not_allowed'});
  if (typeof req.headers?.authorization !== 'string') return res.status(401).json({error:'login_required'});
  try {
    verifyLogin ??= createLoginVerifier({config,supabaseSecretKey:process.env.SUPABASE_SECRET_KEY});
    const user=await verifyLogin(req.headers.authorization);
    if (!user) return res.status(401).json({error:'login_required'});
    db ??= createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    if (req.method==='POST') {
      if (Object.keys(req.query??{}).length) return res.status(400).json({error:'query_not_allowed'});
      let input=req.body, publicKey;
      try {
        if (typeof input==='string') input=JSON.parse(input);
        if (!input || Object.keys(input).join(',')!=='publicKey') throw Error();
        publicKey=normalizePublicKey(input.publicKey);
      } catch { return res.status(400).json({error:'invalid_public_key'}); }
      const {data,error}=await db.from('stage11_devices').insert({owner_id:user.userId,public_jwk:publicKey}).select('id,status,expires_at').single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    const id=req.query?.id;
    if (Object.keys(req.query??{}).join(',')!=='id'||typeof id!=='string'||!UUID.test(id)) return res.status(400).json({error:'invalid_device_id'});
    const {data,error}=await db.from('stage11_devices').select('id,status,approved_at,expires_at').eq('id',id).eq('owner_id',user.userId).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({error:'device_not_found'});
    const status=Date.parse(data.expires_at)<=Date.now()?'expired':data.status==='approved'&&!data.approved_at?'pending':data.status;
    return res.status(200).json({id:data.id,status,expires_at:data.expires_at});
  } catch { return res.status(503).json({error:'device_service_unavailable'}); }
}
