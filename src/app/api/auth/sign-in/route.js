import * as oidc from 'openid-client';
import { NextResponse } from 'next/server';
import { getCallbackUrl, getOidcConfiguration, getOidcScope, isOidcConfigured, safeReturnTo } from '@/server/auth/oidcConfig';
import { cookieOptions, createLoginTransaction, TRANSACTION_AGE, TRANSACTION_COOKIE } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const url = new URL(request.url);
  const returnTo = safeReturnTo(url.searchParams.get('returnTo'));

  if (!isOidcConfigured()) {
    return NextResponse.json(
      { success: false, message: 'OIDC is not configured on this server' },
      { status: 503 }
    );
  }

  try {
    const configuration = await getOidcConfiguration();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const authUrl = oidc.buildAuthorizationUrl(configuration, {
      redirect_uri: getCallbackUrl(request.url),
      response_type: 'code',
      scope: getOidcScope(),
      code_challenge: await oidc.calculatePKCECodeChallenge(codeVerifier),
      code_challenge_method: 'S256',
      state,
      nonce,
    });

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(
      TRANSACTION_COOKIE,
      await createLoginTransaction({ state, nonce, codeVerifier, returnTo }),
      { ...cookieOptions(request.url), maxAge: TRANSACTION_AGE }
    );
    return response;
  } catch (error) {
    console.error('[oidc] sign-in failed:', error);
    const failUrl = new URL('/', request.url);
    failUrl.searchParams.set('authError', 'provider_unavailable');
    return NextResponse.redirect(failUrl);
  }
}
