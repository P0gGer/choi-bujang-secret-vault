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
