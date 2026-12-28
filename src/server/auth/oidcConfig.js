import * as oidc from 'openid-client';

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function isOidcConfigured() {
  const issuer = process.env.OIDC_ISSUER?.trim();
  const clientId = process.env.OIDC_CLIENT_ID?.trim();
  const clientSecret = process.env.OIDC_CLIENT_SECRET?.trim();
  const sessionSecret = process.env.SESSION_SECRET?.trim();
  return Boolean(issuer && clientId && clientSecret && sessionSecret && sessionSecret.length >= 32);
}

let cachedConfigPromise;
let cachedConfigKey = '';

export function getOidcConfiguration() {
  const issuer = required('OIDC_ISSUER').replace(/\/+$/, '');
  const clientId = required('OIDC_CLIENT_ID');
  const clientSecret = required('OIDC_CLIENT_SECRET');
  const tokenAuthMethod = process.env.OIDC_TOKEN_AUTH_METHOD?.trim() || 'client_secret_basic';
  if (tokenAuthMethod !== 'client_secret_post' && tokenAuthMethod !== 'client_secret_basic') {
    throw new Error('OIDC_TOKEN_AUTH_METHOD must be client_secret_post or client_secret_basic');
  }

  const key = `${issuer}|${clientId}|${tokenAuthMethod}`;
  if (!cachedConfigPromise || cachedConfigKey !== key) {
    cachedConfigKey = key;
    cachedConfigPromise = oidc.discovery(
      new URL(issuer),
      clientId,
      { token_endpoint_auth_method: tokenAuthMethod },
      tokenAuthMethod === 'client_secret_basic'
        ? oidc.ClientSecretBasic(clientSecret)
        : oidc.ClientSecretPost(clientSecret)
    ).catch((err) => {
      cachedConfigPromise = undefined;
      throw err;
    });
  }
  return cachedConfigPromise;
}

export function getOidcScope() {
  return process.env.OIDC_SCOPE?.trim() || 'openid profile email';
}

export function appOrigin(requestUrl) {
  const configured = process.env.APP_URL?.trim();
  if (configured) return new URL(configured).origin;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_URL is required in production');
  }
  return new URL(requestUrl).origin;
}

export function getCallbackUrl(requestUrl) {
  return new URL('/api/auth/callback', appOrigin(requestUrl)).toString();
}

export function safeReturnTo(value) {
  if (!value || typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  return value;
}
