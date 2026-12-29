/**
 * Checks accounts, privacy and sealing against a running backend. Creates two users, so never point it at production.
 * AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... node scripts/check-backend.ts
 */
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

const password = randomBytes(18).toString('base64');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

async function person(tag: string) {
  const backend = createClientFromEnv();
  const email = `check-${tag}-${Date.now()}@example.com`;
  console.log('test user:', email);
  for (const step of [await backend.auth.signUp.email({ email, password, name: tag }), await backend.auth.signIn.email({ email, password })]) {
    assert.equal(step.error, null, step.error?.message);
  }
  return backend;
}

const a = await person('a');
const b = await person('b');
const cargo = '\uFEFFtime,temp °C\r\n2026-12-15 08:30,1\r\n';
const row = { name: 'Check', details: { from: 'A' }, cargo_csv: cargo, container_csv: null };

const saved = await a.from('saved_cases').insert(row).select('*').single();
assert.equal(saved.error, null, saved.error?.message);
const { id, cargo_csv, cargo_sha256, container_sha256, sealed_at } = saved.data as unknown as Record<string, string | null>;
try {
  assert.equal(cargo_csv, cargo, 'the file comes back byte for byte');
  assert.equal(cargo_sha256, sha(cargo), 'the fingerprint matches the original file');
  assert.equal(container_sha256, null);
  assert.ok(Math.abs(Date.parse(sealed_at!) - Date.now()) < 120_000, 'the date is the server’s');

  assert.equal((await b.from('saved_cases').select('id')).data?.length, 0, 'another user sees nothing');
  assert.equal((await b.from('saved_cases').delete().eq('id', id!).select('id')).data?.length, 0, 'another user deletes nothing');
  assert.ok((await createClientFromEnv().from('saved_cases').select('id')).error, 'a visitor cannot read');
  assert.ok((await a.from('saved_cases').update({ name: 'Changed' }).eq('id', id!)).error, 'the owner cannot change a sealed case');
  for (const forged of [{ sealed_at: '2020-01-01T00:00:00Z' }, { cargo_sha256: 'x' }, { owner_id: 'x' }]) {
    assert.ok((await a.from('saved_cases').insert({ ...row, ...forged })).error, `the client cannot set ${Object.keys(forged)[0]}`);
  }
  assert.ok((await a.from('saved_cases').insert({ ...row, name: '  ' })).error, 'a blank name is refused');
  console.log('OK: accounts, privacy and sealing work');
} finally {
  await a.from('saved_cases').delete().eq('id', id!);
}
assert.equal((await a.from('saved_cases').select('id')).data?.length, 0, 'the owner can delete it');
