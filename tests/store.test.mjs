import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/store.mjs';

const input = { employee: 'Asha Rao', system: 'GitHub', reason: 'Review team pull requests' };

function fresh(t) {
  const store = openStore(':memory:');
  t.after(() => store.close());
  return store;
}

test('creates and lists a pending request with a timestamped creator', (t) => {
  const store = fresh(t);
  const request = store.create(input);
  assert.equal(request.status, 'Pending');
  assert.equal(request.history.length, 1);
  assert.equal(request.history[0].action, 'Created');
  assert.equal(request.history[0].actor, input.employee);
  assert.ok(Number.isFinite(Date.parse(request.history[0].at)));
  assert.deepEqual(store.list(), [request]);
});

test('validates system and required creation fields', (t) => {
  const store = fresh(t);
  assert.throws(() => store.create({ ...input, system: 'Other' }), { status: 400 });
  assert.throws(() => store.create({ ...input, employee: ' ' }), { status: 400 });
  assert.deepEqual(store.list(), []);
});

test('approves once and preserves the manager and timestamp', (t) => {
  const store = fresh(t);
  const { id } = store.create(input);
  assert.throws(() => store.decide(id, 'approve', {}), { status: 400 });
  const approved = store.decide(id, 'approve', { manager: 'Ravi Shah' });
  assert.equal(approved.status, 'Approved');
  assert.equal(approved.history[1].actor, 'Ravi Shah');
  assert.ok(Date.parse(approved.history[1].at) >= Date.parse(approved.history[0].at));
  assert.throws(() => store.decide(id, 'reject', { manager: 'Nina Shah', reason: 'Denied' }), { status: 409 });
  assert.deepEqual(store.list(), [approved]);
});

test('requires a rejection reason and records it with the manager', (t) => {
  const store = fresh(t);
  const { id } = store.create(input);
  assert.throws(() => store.decide(id, 'reject', { manager: 'Ravi Shah', reason: ' ' }), { status: 400 });
  assert.equal(store.list()[0].status, 'Pending');
  const rejected = store.decide(id, 'reject', { manager: 'Ravi Shah', reason: 'Use the existing team account' });
  assert.equal(rejected.status, 'Rejected');
  assert.equal(rejected.history[1].actor, 'Ravi Shah');
  assert.equal(rejected.history[1].reason, 'Use the existing team account');
});

test('persists history across database connections', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'access-requests-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'requests.sqlite');
  const writer = openStore(path);
  const request = writer.create(input);
  const saved = writer.decide(request.id, 'approve', { manager: 'Ravi Shah' });
  writer.close();
  const reader = openStore(path);
  try {
    assert.deepEqual(reader.list(), [saved]);
  } finally {
    reader.close();
  }
});
