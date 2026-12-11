import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Snapshot values are JSON objects, arrays and primitives.
function equalJson(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object'
      || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (Array.isArray(a) && a.length !== b.length) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key =>
    Object.prototype.hasOwnProperty.call(b, key) && equalJson(a[key], b[key]));
}
function requireCondition(condition, label) {
  if (!condition) throw new Error(label);
}
function requireEqual(actual, expected, label) {
  requireCondition(Object.is(actual, expected), label || 'policy fixture equality failed');
}

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('docs/stage10-policy-snapshot.json', root), 'utf8'));
const hash = (algorithm, data) => createHash(algorithm).update(data).digest('hex');
const baseline = {};
// The committed copy was extracted from the original baseline and verified
// against its Git blob IDs and SHA-256 before being added to this repository.
let snapshotText;
try {
  snapshotText = readFileSync(new URL('docs/stage10-policy-baseline-files.json', root), 'utf8');
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
  throw new Error('policy_baseline_unavailable');
}
const snapshot = JSON.parse(snapshotText);
requireEqual(snapshot.baselineCommit, manifest.baselineCommit, 'policy_baseline_commit_mismatch');
for (const [path, expected] of Object.entries(manifest.gitBlobs)) {
  const entry = snapshot.files?.[path];
  if (!entry || typeof entry.text !== 'string' || typeof entry.sha256 !== 'string') {
    throw new Error('policy_baseline_unavailable');
  }
  requireEqual(entry.gitBlob, expected, 'policy_snapshot_integrity_failed: ' + path);
  requireEqual(hash('sha256', entry.text), entry.sha256, 'policy_snapshot_integrity_failed: ' + path);
  baseline[path] = entry.text;
}
requireEqual(hash('sha256', manifest.dbPolicy.payload), manifest.dbPolicy.sha256, 'db_snapshot_integrity_failed');
const safeRoutes = JSON.parse(baseline['aleph.config.json']).allowedRoutes;
const currentRoutes = JSON.parse(readFileSync(new URL('aleph.config.json', root), 'utf8')).allowedRoutes;
requireCondition(equalJson(currentRoutes, safeRoutes), 'operating_routes_changed');
// Compare checked-out text independent of Git autocrlf, while preserving baseline Git blob identity checks above.
const lf = text => text.replace(/\r\n/g, '\n');
requireEqual(lf(readFileSync(new URL('src/decider.mjs', root), 'utf8')), lf(baseline['src/decider.mjs']), 'operating_decider_changed');

// Isolated in-memory policy copy; never execute SQL or change production files.
const safe = JSON.parse(manifest.dbPolicy.payload);
const trial = JSON.parse(JSON.stringify(safe));
const policy = trial.policies.find(p => p.name === 'notes_select_own');
requireCondition(Boolean(policy), 'notes_select_own policy missing');
const before = policy.using;
policy.using = 'true';
console.log('복원 기준:', manifest.baselineCommit);
console.log('시험 정책 변경 범위: notes_select_own.using');
console.log(JSON.stringify({ before, after: policy.using }));
const restored = JSON.parse(JSON.stringify(safe));
requireCondition(equalJson(restored, safe), 'policy_restore_mismatch');
requireCondition(!equalJson(trial, restored), 'trial_policy_not_changed');
// Local model of the server ownership predicate, not a live database test.
const canRead = (actor, owner) => actor === owner && restored.policies.some(p =>
  p.name === 'notes_select_own' && p.using === before);
requireEqual(canRead('fixture_b', 'fixture_a'), false);
requireEqual(canRead('fixture_a', 'fixture_a'), true);
console.log('시험 정책 복원: 통과');
console.log('소유권 모형: B→A 거부, A→A 허용');
console.log('운영 정책 변경 없음; 실제 API 권한 시험은 별도 수행');
