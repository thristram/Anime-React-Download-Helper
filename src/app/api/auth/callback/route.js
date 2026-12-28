import * as oidc from 'openid-client';
import { NextResponse } from 'next/server';
import { getOidcConfiguration, safeReturnTo } from '@/server/auth/oidcConfig';
import {
  cookieOptions,
  createSession,
  readLoginTransaction,
  selectJwtBearerToken,
  SESSION_AGE,
  SESSION_COOKIE,
  TRANSACTION_COOKIE,
} from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function failed(request, reason) {
  const url = new URL('/', request.url);
  url.searchParams.set('authError', reason);
  const response = NextResponse.redirect(url);
  response.cookies.delete(TRANSACTION_COOKIE);
  return response;
}

export async function GET(request) {
  const url = new URL(request.url);
  const tx = await readLoginTransaction(request.cookies.get(TRANSACTION_COOKIE)?.value);
  if (!tx) return failed(request, 'expired');
  if (url.searchParams.has('error')) return failed(request, 'denied');

  try {
    const configuration = await getOidcConfiguration();
    const tokenResponse = await oidc.authorizationCodeGrant(configuration, url, {
      pkceCodeVerifier: tx.codeVerifier,
      expectedState: tx.state,
      expectedNonce: tx.nonce,
      idTokenExpected: true,
    });

    const claims = tokenResponse.claims();
    const issuer = claims?.iss;
    const subject = claims?.sub;
    const email = typeof claims?.email === 'string' ? claims.email : '';
    const name = typeof claims?.name === 'string' && claims.name ? claims.name : email || subject;
    if (!issuer || !subject) return failed(request, 'profile');

    const bearerToken = selectJwtBearerToken(tokenResponse);
    const response = NextResponse.redirect(new URL(safeReturnTo(tx.returnTo), request.url));
    response.cookies.set(
      SESSION_COOKIE,
      await createSession({ issuer, subject, email, name, bearerToken }),
      { ...cookieOptions(request.url), maxAge: SESSION_AGE }
    );
    response.cookies.delete(TRANSACTION_COOKIE);
    return response;
  } catch (error) {
    console.error('[oidc] callback failed:', error);
    return failed(request, 'callback');
  }
}
