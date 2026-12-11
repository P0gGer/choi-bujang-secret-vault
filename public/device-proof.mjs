// Shared canonical request representation. No secret material is stored here.
export function canonicalJson(value) {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
export function proofMessage({deviceId, method, path, timestamp, nonce, tokenHash, bodyHash}) {
  return JSON.stringify(['byte-back-device-v1', deviceId, method, path, timestamp, nonce, tokenHash, bodyHash]);
}

export async function signedHeaders({deviceId,method,path,authorization,body,key,timestamp=String(Date.now()),nonce=crypto.randomUUID()}) {
  const encoder=new TextEncoder();
  const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
  const message=proofMessage({deviceId,method,path,timestamp,nonce,tokenHash:await digest(authorization),bodyHash:await digest(canonicalJson(body))});
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,encoder.encode(message));
  const encoded=btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return {'x-device-id':deviceId,'x-device-time':timestamp,'x-device-nonce':nonce,'x-device-signature':encoded};
}
