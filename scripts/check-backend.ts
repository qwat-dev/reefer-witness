/**
 * Checks accounts, privacy and sealing against the local backend, whose test mailbox holds the codes. It creates users.
 * AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... node scripts/check-backend.ts
 */
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

const password = randomBytes(18).toString('base64');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MAILBOX = 'http://localhost:8025/api/v1';

/** The newest code sent to that address. */
async function codeFor(email: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const { messages } = await (await fetch(`${MAILBOX}/search?query=${encodeURIComponent(`to:${email} subject:code`)}`)).json() as { messages: { ID: string }[] };
    if (messages[0]) return /\b\d{6}\b/.exec((await (await fetch(`${MAILBOX}/message/${messages[0].ID}`)).json() as { Text: string }).Text)![0];
    await pause(250);
  }
  throw new Error(`no code arrived for ${email}`);
}
const fails = async (call: Promise<unknown>) => call.then((r) => Boolean((r as { error?: unknown } | null)?.error), () => true);
const wrong = (code: string) => (code === '111111' ? '222222' : '111111');

/** Someone who opens a link: only an address and the PIN sent to it. */
async function guest(email: string) {
  const backend = createClientFromEnv();
  assert.equal((await backend.auth.emailOtp.sendVerificationOtp({ email })).error, null);
  const pin = await codeFor(email);
  assert.ok((await backend.auth.signIn.emailOtp({ email, otp: wrong(pin) })).error, 'a wrong PIN is refused');
  assert.equal((await backend.auth.signIn.emailOtp({ email, otp: pin })).error, null, 'the PIN signs in');
  return backend;
}

async function person(tag: string) {
  const backend = createClientFromEnv();
  const email = `check-${tag}-${Date.now()}@example.com`;
  console.log('test user:', email);
  const created = await backend.auth.signUp.email({ email, password, name: tag });
  assert.equal(created.error, null, created.error?.message);
  assert.equal(created.data?.session, null, 'signing up does not open a session');
  assert.equal((await backend.auth.signIn.email({ email, password })).error?.code, 'EMAIL_NOT_VERIFIED', 'nobody enters with an unverified address');
  const verify = (otp: string) => backend.auth.$fetch('/email-otp/verify-email', { method: 'POST', body: { email, otp } });
  await backend.auth.$fetch('/email-otp/send-verification-otp', { method: 'POST', body: { email, type: 'email-verification' } });
  const code = await codeFor(email);
  assert.ok(await fails(verify(wrong(code))), 'a wrong code is refused');
  assert.ok(!(await fails(verify(code))), 'the code verifies the address');
  const entered = await backend.auth.signIn.email({ email, password });
  assert.equal(entered.error, null, entered.error?.message);
  return backend;
}

const a = await person('a');
const b = await person('b');
const cargo = '\uFEFFtime,temp °C\r\n2026-12-15 08:30,1\r\n';
const row = { name: 'Check', details: { from: 'A' }, cargo_csv: cargo, container_csv: null, alerts: ['temperature', 'delay'] };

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
  assert.ok((await a.from('saved_cases').insert({ ...row, alerts: ['anything'] })).error, 'an unknown alert is refused');

  // The link: only the owner creates it, only its recipient reads that case, and deleting it closes the door.
  const visitor = createClientFromEnv();
  const recipient = `check-guest-${Date.now()}@example.com`;
  const invited = await guest(recipient);
  const open = async (token: string, by: typeof visitor = invited) => (await by.rpc('shared_case', { share_token: token })) as unknown as { data: Record<string, unknown>[] | null; error: unknown };
  assert.ok((await b.from('case_shares').insert({ case_id: id!, recipient })).error, 'another user cannot share it');
  assert.ok((await a.from('case_shares').insert({ case_id: id!, recipient, expires_at: '2099-01-01T00:00:00Z' })).error, 'the owner cannot choose the expiry');
  for (const bad of [{}, { recipient: 'nobody' }, { recipient: ' Upper@example.com' }]) {
    assert.ok((await a.from('case_shares').insert({ case_id: id!, ...bad })).error, 'a link needs a clean address');
  }
  const share = await a.from('case_shares').insert({ case_id: id!, recipient }).select('id, token').single();
  assert.equal(share.error, null, share.error?.message);
  const link = share.data as unknown as { id: string; token: string };
  assert.ok((await visitor.from('case_shares').select('token')).error, 'a visitor cannot list links');
  assert.equal((await b.from('case_shares').select('token')).data?.length, 0, 'another user cannot list links');
  assert.equal((await open(link.token, visitor)).data?.length, 0, 'the link alone opens nothing');
  assert.equal((await open(link.token, b)).data?.length, 0, 'a forwarded link opens nothing for another account');
  assert.equal((await open(link.token, a)).data?.length, 1, 'the owner can check the link');
  assert.equal((await invited.from('saved_cases').select('id')).data?.length, 0, 'the recipient cannot list cases');
  const [seen] = (await open(link.token)).data ?? [];
  assert.equal(seen?.cargo_csv, cargo, 'the link opens the sealed file');
  assert.ok(!('alerts' in seen!), 'the link does not show the owner’s assessment');
  assert.ok(!('owner_id' in seen!) && !('id' in seen!), 'the link does not say who owns the case');
  assert.equal((await open(crypto.randomUUID())).data?.length, 0, 'another token opens nothing');
  assert.equal((await b.from('case_shares').delete().eq('id', link.id).select('id')).data?.length, 0, 'another user cannot disable it');
  await a.from('case_shares').delete().eq('id', link.id);
  assert.equal((await open(link.token)).data?.length, 0, 'a disabled link opens nothing');

  // Many saves at once must not pass the limits.
  const many = await Promise.all(Array.from({ length: 25 }, () => b.from('saved_cases').insert({ ...row, name: 'Many' }).select('id').single()));
  assert.equal(many.filter((r) => !r.error).length, 20, 'an account holds 20 cases, even when saved at the same time');
  await b.from('saved_cases').delete().eq('name', 'Many');
  const big = 'x'.repeat(2 * 1024 * 1024);
  let kept = 0;
  while (kept < 20 && !(await b.from('saved_cases').insert({ ...row, name: 'Big', cargo_csv: big, container_csv: big }).select('id').single()).error) kept++;
  assert.equal(kept, 5, 'an account holds 20 MB');
  await b.from('saved_cases').delete().eq('name', 'Big');
  assert.ok((await createClientFromEnv().auth.signUp.email({ email: `check-weak-${Date.now()}@example.com`, password: 'short-pass1', name: 'weak' })).error, 'a short password is refused');
  console.log('OK: accounts, privacy, sealing and links work');
} finally {
  await a.from('saved_cases').delete().eq('id', id!);
}
assert.equal((await a.from('saved_cases').select('id')).data?.length, 0, 'the owner can delete it');
