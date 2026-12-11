import {createHash} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createLoginVerifier} from '../src/verify-login.mjs';
import {requireDevice} from '../src/device-guard.mjs';
import {auditResponse} from '../src/audit-meta.mjs';
import {decide,RULE_IDS} from '../src/decider.mjs';
import {detect} from '../src/detect.mjs';
import {fixtureRequests} from '../scripts/fixture-7.mjs';
import config from '../aleph.config.json' with {type:'json'};
import snapshot from '../docs/stage10-policy-snapshot.json' with {type:'json'};

let db,verifyLogin;
export default async function handler(req,res) {
  auditResponse(req,res,'command-center');
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET') return res.status(405).json({error:'method_not_allowed'});
  if(typeof req.headers?.authorization!=='string') return res.status(401).json({error:'login_required'});
  try {
    verifyLogin??=createLoginVerifier({config,supabaseSecretKey:process.env.SUPABASE_SECRET_KEY});
    const user=await verifyLogin(req.headers.authorization);
    if(!user) return res.status(401).json({error:'login_required'});
    if(Object.keys(req.query??{}).length) return res.status(400).json({error:'query_not_allowed'});
    db??=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    if(!await requireDevice(db,user,req,'/api/command-center')) return res.status(403).json({error:'device_proof_required'});
    const {normal,suspicious}=fixtureRequests();
    const decisions=[];
    for(const [label,input] of [['정상 등록',normal],['미등록',{...normal,requestId:crypto.randomUUID(),deviceRegistered:false}],['복합 이상',suspicious],['재인증 완료',{...suspicious,requestId:crypto.randomUUID(),stepUp:{verified:true,authAgeSeconds:60}}],['구역 밖',{...normal,requestId:crypto.randomUUID(),service:'instructor',path:'/api/instructor/demo',route:'GET /api/instructor/:id'}]]) {
      const result=await decide(input);
      decisions.push({label,decision:result.decision,reasonCode:result.reasonCode,requestId:result.requestId,ruleIds:result.ruleIds});
    }
    const events=n=>Array.from({length:n},(_,i)=>({at:new Date(Date.UTC(2026,9,1)+i*2000).toISOString(),method:'GET',identity:{sub:'stage12_fixture'}}));
    const detection=[30,120,121].map(count=>{const result=detect(events(count));return {count,action:result.action,reasonCode:result.reasonCode??null};});
    const hashMatches=createHash('sha256').update(snapshot.dbPolicy.payload).digest('hex')===snapshot.dbPolicy.sha256;
    const result={step:config.step,source:'student_fixture_on_server',ruleIds:RULE_IDS,decisions,detection,
      deviceProof:'verified_for_this_request',recovery:{baselineCommit:snapshot.baselineCommit,snapshotHashMatches:hashMatches,actualRestore:'not_run'},
      engine:{source:'ALEPH SDP engine',operationalDecisions:'not_observed',operationalDetection:'not_observed',identityRevocation:'not_observed',officialAttacks:{total:41,observed:0,status:'not_run'}}};
    // Log exactly the safe aggregate returned by this API; no payload of protected requests.
    console.info('stage12_summary',JSON.stringify({requestId:res.getHeader('X-Aleph-Request-Id'),step:result.step,rules:result.ruleIds,decisions:decisions.map(d=>({requestId:d.requestId,decision:d.decision,reasonCode:d.reasonCode})),detection,recovery:result.recovery,engine:result.engine}));
    return res.status(200).json(result);
  } catch {return res.status(503).json({error:'summary_unavailable'});}
}
