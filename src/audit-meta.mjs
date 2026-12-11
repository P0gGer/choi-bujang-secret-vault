import {randomUUID} from 'node:crypto';

// Only request metadata; never log URL parameters, identities, headers or payloads.
export function auditResponse(req,res,route) {
  const requestId=randomUUID(), checkedAt=new Date().toISOString();
  const method=['GET','POST','PUT','DELETE','HEAD','OPTIONS','PATCH'].includes(req.method)?req.method:'OTHER';
  res.setHeader('X-Aleph-Request-Id',requestId);
  res.setHeader('X-Aleph-Checked-At',checkedAt);
  const original=res.json.bind(res);
  res.json=function(data) {
    console.info('stage12_api_result',JSON.stringify({requestId,checkedAt,route,method,status:res.statusCode}));
    return original(data);
  };
}
