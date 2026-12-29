/** Accounts and saved cases, on the Amplify backend. The SDK loads only when someone opens this part of the app. */
import type { Alert } from './alerts.ts';
import type { FleetItem } from './finder.ts';
import type { OwnDetails } from './own.ts';

export interface User {
  id: string;
  email: string;
}
export interface SavedCase {
  id: string;
  name: string;
  sealed_at: string;
}
export interface SavedCaseFiles extends SavedCase {
  details: OwnDetails;
  cargo_csv: string;
  container_csv: string | null;
  cargo_sha256: string;
  container_sha256: string | null;
}

export type BackendProblem = 'OFFLINE' | 'CREDENTIALS' | 'EMAIL_TAKEN' | 'EMAIL_INVALID' | 'PASSWORD_SHORT' | 'TOO_MANY' | 'FULL' | 'SIGNED_OUT' | 'LINK_EXPIRED' | 'UNKNOWN';
export class BackendError extends Error {
  readonly problem: BackendProblem;
  constructor(problem: BackendProblem) {
    super(problem);
    this.name = 'BackendError';
    this.problem = problem;
  }
}

const url: string = import.meta.env.AMPLIFY_BACKEND_URL;
const key: string = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
export const hasBackend = url !== '' && key !== '';

const connect = async () => (await import('@aws-amplifygen3/backend-client-js')).createClient(url, key);
let client: ReturnType<typeof connect> | undefined;
async function backend() {
  client ??= connect();
  try {
    return await client;
  } catch {
    client = undefined;
    throw new BackendError('OFFLINE');
  }
}

function check(error: unknown): void {
  if (!error) return;
  const { code = '', status, message = '' } = error as { code?: string; status?: number; message?: string };
  console.error('Backend:', status, code, message);
  if (/INVALID_EMAIL_OR_PASSWORD/.test(code)) throw new BackendError('CREDENTIALS');
  if (/USER_ALREADY_EXISTS/.test(code)) throw new BackendError('EMAIL_TAKEN');
  if (/INVALID_TOKEN|TOKEN_EXPIRED/.test(code)) throw new BackendError('LINK_EXPIRED');
  if (/INVALID_EMAIL/.test(code)) throw new BackendError('EMAIL_INVALID');
  if (/PASSWORD_TOO_(SHORT|LONG)/.test(code)) throw new BackendError('PASSWORD_SHORT');
  if (message.includes('saved_cases_limit')) throw new BackendError('FULL');
  if (status === 429) throw new BackendError('TOO_MANY');
  if (code === '42501' || status === 401) throw new BackendError('SIGNED_OUT');
  if (status === 0 || /failed to fetch|networkerror|load failed/i.test(message)) throw new BackendError('OFFLINE');
  throw new BackendError('UNKNOWN');
}

export async function currentUser(): Promise<User | null> {
  const { data, error } = await (await backend()).auth.getSession();
  check(error);
  const user = data?.session?.user;
  return user ? { id: user.id, email: user.email ?? '' } : null;
}

export async function signIn(email: string, password: string): Promise<User | null> {
  const { error } = await (await backend()).auth.signIn.email({ email, password });
  check(error);
  return currentUser();
}

export async function signUp(email: string, password: string): Promise<User | null> {
  const { error } = await (await backend()).auth.signUp.email({ email, password, name: email.split('@')[0]! });
  check(error);
  return (await currentUser()) ?? signIn(email, password);
}

/** Answers the same whether or not the address has an account, so it cannot be used to find out. */
export async function requestReset(email: string, returnTo: string): Promise<void> {
  const { error } = await (await backend()).auth.requestPasswordReset({ email, redirectTo: returnTo });
  check(error);
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const { error } = await (await backend()).auth.resetPassword({ token, newPassword });
  check(error);
}

export async function signOut(): Promise<void> {
  const { error } = await (await backend()).auth.signOut();
  check(error);
}

/** A saved case as the list shows it. */
export type ListedCase = SavedCase & FleetItem;

/** Older cases may lack some of these values. */
type ListedRow = SavedCase & { alerts: Alert[] | null } & Record<'product' | 'productName' | 'from' | 'to' | 'container' | 'booking' | 'billOfLading' | 'vessel', string | null>;
const LISTED = `id, name, sealed_at, alerts, product:details->>product, productName:details->>productName, from:details->>from, to:details->>to, ${
  ['container', 'booking', 'billOfLading', 'vessel'].map((r) => `${r}:details->papers->references->>${r}`).join(', ')}`;

export async function listCases(): Promise<ListedCase[]> {
  const { data, error } = await (await backend()).from('saved_cases').select(LISTED).order('sealed_at', { ascending: false });
  check(error);
  return ((data ?? []) as unknown as ListedRow[]).map(({ id, name, sealed_at, alerts, product, productName, from, to, container, booking, billOfLading, vessel }) => ({
    id, name, sealed_at, alerts, noticeBy: null, cargo: { product: product ?? '', productName: productName ?? '' },
    from: from ?? '', to: to ?? '', container: container ?? '', booking: booking ?? '', billOfLading: billOfLading ?? '', vessel: vessel ?? '',
  }));
}

const FILES = 'id, name, sealed_at, details, cargo_csv, container_csv, cargo_sha256, container_sha256';

export async function openCase(id: string): Promise<SavedCaseFiles> {
  const { data, error } = await (await backend()).from('saved_cases').select(FILES).eq('id', id).single();
  check(error);
  return data as unknown as SavedCaseFiles;
}

/** The database answers with the fingerprints and the date it set. */
export async function saveCase(row: { name: string; details: OwnDetails; cargo_csv: string; container_csv: string | null; alerts: Alert[] }): Promise<SavedCaseFiles> {
  const { data, error } = await (await backend()).from('saved_cases').insert(row).select(FILES).single();
  check(error);
  return data as unknown as SavedCaseFiles;
}

export async function deleteCase(id: string): Promise<void> {
  const { error } = await (await backend()).from('saved_cases').delete().eq('id', id);
  check(error);
}

export interface Share {
  id: string;
  token: string;
  expires_at: string;
}
export type SharedCase = Omit<SavedCaseFiles, 'id'> & { expires_at: string };

const SHARE = 'id, token, expires_at';

export async function shareOf(caseId: string): Promise<Share | null> {
  const { data, error } = await (await backend()).from('case_shares').select(SHARE).eq('case_id', caseId);
  check(error);
  const share = ((data ?? []) as unknown as Share[])[0] ?? null;
  if (!share || Date.parse(share.expires_at) > Date.now()) return share;
  // An expired link makes room for a new one.
  await revokeShare(share.id);
  return null;
}

/** The database chooses the token and the expiry. */
export async function createShare(caseId: string): Promise<Share> {
  const { data, error } = await (await backend()).from('case_shares').insert({ case_id: caseId }).select(SHARE).single();
  check(error);
  return data as unknown as Share;
}

export async function revokeShare(id: string): Promise<void> {
  const { error } = await (await backend()).from('case_shares').delete().eq('id', id);
  check(error);
}

/** Null when the link has expired or was disabled. Needs no account. */
export async function openShared(token: string): Promise<SharedCase | null> {
  const { data, error } = await (await backend()).rpc('shared_case', { share_token: token });
  check(error);
  return ((data ?? []) as unknown as SharedCase[])[0] ?? null;
}
