// Small Pingovo client. Needs Node.js 18 or newer, no packages to install.
// Docs: https://pingovo.com/docs/api-overview

const BASE_URL = process.env.PINGOVO_BASE_URL ?? 'https://api.pingovo.com/api/v1';

async function request(path, { method = 'GET', body, timeoutMs = 10_000 } = {}) {
  const apiKey = process.env.PINGOVO_API_KEY;
  if (!apiKey) throw new Error('Set the PINGOVO_API_KEY environment variable');

  const response = await fetch(BASE_URL + path, {
    method,
    headers: {
      'X-API-Key': apiKey,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.success === false) {
    const error = new Error(json.message ?? `Pingovo returned HTTP ${response.status}`);
    error.status = response.status;
    error.code = json.error;
    error.retryAfter = Number(response.headers.get('retry-after')) || null;
    throw error;
  }
  return json;
}

/** Verify one address. Costs 1 credit. */
export async function verifyEmail(email, options = {}) {
  const json = await request('/verify', { method: 'POST', body: { email }, ...options });
  return json.data;
}

/** Verify up to 50 addresses in one request. Costs 1 credit per address. */
export async function verifyBatch(emails, options = {}) {
  if (emails.length > 50) throw new Error('A batch can hold at most 50 emails');
  const json = await request('/verify/batch', {
    method: 'POST',
    body: { emails },
    timeoutMs: 60_000,
    ...options,
  });
  return json.data.results;
}

/** Credit balance and plan. Free to call. */
export async function getCredits() {
  return (await request('/credits')).data;
}

/** Turn a verification result into a signup decision. */
export function decideSignup(result) {
  if (result.misc?.domainTypo) {
    return { allow: false, reason: `Did you mean ${result.misc.domainTypo}?` };
  }
  if (result.status === 'invalid') {
    return { allow: false, reason: 'This email address cannot receive mail.' };
  }
  if (result.misc?.isDisposable) {
    return { allow: false, reason: 'Please use a permanent email address.' };
  }
  // "safe", "risky" and "unknown" are allowed. Many real addresses are "risky"
  // because their mail server accepts every address, so do not block them.
  return { allow: true, needsConfirmation: result.status !== 'safe' };
}

/** Check a signup. If Pingovo cannot be reached, let the person in. */
export async function checkSignup(email) {
  try {
    return decideSignup(await verifyEmail(email, { timeoutMs: 8_000 }));
  } catch (error) {
    if (error.code === 'INVALID_EMAIL' || error.code === 'EMAIL_REQUIRED') {
      return { allow: false, reason: 'Please enter a valid email address.' };
    }
    console.error('Email check skipped:', error.code ?? error.message);
    return { allow: true, needsConfirmation: true };
  }
}
