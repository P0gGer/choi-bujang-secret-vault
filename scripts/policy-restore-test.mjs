import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('docs/stage10-policy-snapshot.json', root), 'utf8'));
const hash = (algorithm, data) => createHash(algorithm).update(data).digest('hex');
const baseline = {};
for (const [path, expected] of Object.entries(manifest.gitBlobs)) {
  const bytes = execFileSync('git', ['show', manifest.baselineCommit + ':' + path], { maxBuffer: 1024 * 1024 });
  const actual = hash('sha1', Buffer.concat([Buffer.from('blob ' + bytes.length + '\0'), bytes]));
  assert.equal(actual, expected, 'policy_snapshot_integrity_failed: ' + path);
  baseline[path] = bytes.toString('utf8');
}
assert.equal(hash('sha256', manifest.dbPolicy.payload), manifest.dbPolicy.sha256, 'db_snapshot_integrity_failed');
const safeRoutes = JSON.parse(baseline['aleph.config.json']).allowedRoutes;
const currentRoutes = JSON.parse(readFileSync(new URL('aleph.config.json', root), 'utf8')).allowedRoutes;
assert.deepEqual(currentRoutes, safeRoutes, 'operating_routes_changed');
// Compare checked-out text independent of Git autocrlf, while preserving exact baseline blob hash checks above.
const lf = text => text.replace(/\r\n/g, '\n');
assert.equal(lf(readFileSync(new URL('src/decider.mjs', root), 'utf8')), lf(baseline['src/decider.mjs']), 'operating_decider_changed');

// Isolated in-memory policy copy; never execute SQL or change production files.
const safe = JSON.parse(manifest.dbPolicy.payload);
const trial = structuredClone(safe);
const policy = trial.policies.find(p => p.name === 'notes_select_own');
assert.ok(policy);
const before = policy.using;
policy.using = 'true';
console.log('복원 기준:', manifest.baselineCommit);
console.log('시험 정책 변경 범위: notes_select_own.using');
console.log(JSON.stringify({ before, after: policy.using }));
const restored = structuredClone(safe);
assert.deepEqual(restored, safe);
assert.notDeepEqual(trial, restored);
// Local model of the server ownership predicate, not a live database test.
const canRead = (actor, owner) => actor === owner && restored.policies.some(p =>
  p.name === 'notes_select_own' && p.using === before);
assert.equal(canRead('fixture_b', 'fixture_a'), false);
assert.equal(canRead('fixture_a', 'fixture_a'), true);
console.log('시험 정책 복원: 통과');
console.log('소유권 모형: B→A 거부, A→A 허용');
console.log('운영 정책 변경 없음; 실제 API 권한 시험은 별도 수행');
