import { createHash } from 'node:crypto';
import { EncryptJWT, jwtDecrypt } from 'jose';
import { isOidcConfigured } from './oidcConfig.js';

export const SESSION_COOKIE = 'adh_session';
export const TRANSACTION_COOKIE = 'adh_oidc_tx';
export const SESSION_AGE = 8 * 60 * 60;
export const TRANSACTION_AGE = 10 * 60;
const COOKIE_ISSUER = 'anime-download-helper';

function getSessionKey(secretOverride) {
  const secret = (secretOverride ?? process.env.SESSION_SECRET)?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must have at least 32 characters');
  }
  return createHash('sha256').update(secret).digest();
}

async function seal(value, audience, age, secretOverride) {
  return new EncryptJWT(value)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuer(COOKIE_ISSUER)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + age)
    .encrypt(getSessionKey(secretOverride));
}

async function unseal(value, audience, secretOverride) {
  if (!value) return null;
  try {
    const { payload } = await jwtDecrypt(value, getSessionKey(secretOverride), {
      issuer: COOKIE_ISSUER,
      audience,
    });
    return payload;
  } catch {
    return null;
  }
}

export function selectJwtBearerToken(tokenResponse) {
  const isJwt = (t) => typeof t === 'string' && t.split('.').length === 3;
  if (isJwt(tokenResponse?.access_token)) return tokenResponse.access_token;
  if (isJwt(tokenResponse?.id_token)) return tokenResponse.id_token;
  return typeof tokenResponse?.access_token === 'string' ? tokenResponse.access_token : '';
}

export async function createSession(session, secretOverride) {
  return seal(
    {
      issuer: String(session.issuer || ''),
      subject: String(session.subject || ''),
      email: String(session.email || ''),
      name: String(session.name || ''),
      bearerToken: String(session.bearerToken || ''),
    },
    'session',
    SESSION_AGE,
    secretOverride
  );
}

export async function readSession(value, secretOverride) {
  const payload = await unseal(value, 'session', secretOverride);
  if (!payload || typeof payload.issuer !== 'string' || typeof payload.subject !== 'string' || !payload.subject) {
    return null;
  }
  return {
    issuer: payload.issuer,
    subject: payload.subject,
    email: typeof payload.email === 'string' ? payload.email : '',
    name: typeof payload.name === 'string' ? payload.name : '',
    bearerToken: typeof payload.bearerToken === 'string' ? payload.bearerToken : '',
  };
}

export async function createLoginTransaction(tx, secretOverride) {
  return seal(
    {
      state: String(tx.state),
      nonce: String(tx.nonce),
      codeVerifier: String(tx.codeVerifier),
      returnTo: String(tx.returnTo || '/'),
    },
    'oidc',
    TRANSACTION_AGE,
    secretOverride
  );
}

export async function readLoginTransaction(value, secretOverride) {
  const payload = await unseal(value, 'oidc', secretOverride);
  if (!payload) return null;
  for (const field of ['state', 'nonce', 'codeVerifier', 'returnTo']) {
    if (typeof payload[field] !== 'string' || !payload[field]) return null;
  }
  return {
    state: payload.state,
    nonce: payload.nonce,
    codeVerifier: payload.codeVerifier,
    returnTo: payload.returnTo,
  };
}

export function cookieOptions(requestUrl) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || new URL(requestUrl).protocol === 'https:',
    path: '/',
  };
}

export async function getServerAuthContext() {
  const oidcEnabled = isOidcConfigured();
  const devCustomerId = (process.env.DEV_CUSTOMER_ID || process.env.DEV_BYPASS_CUSTOMER_ID || '60000215').trim();
  if (!oidcEnabled) {
    return {
      oidcEnabled: false,
      authenticated: true,
      user: null,
      bearerToken: '',
      devCustomerId,
    };
  }

  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  const session = await readSession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) {
    return {
      oidcEnabled: true,
      authenticated: false,
      user: null,
      bearerToken: '',
      devCustomerId: '',
    };
  }

  return {
    oidcEnabled: true,
    authenticated: true,
    user: {
      issuer: session.issuer,
      subject: session.subject,
      email: session.email,
      name: session.name,
    },
    bearerToken: session.bearerToken,
    devCustomerId: '',
  };
}
