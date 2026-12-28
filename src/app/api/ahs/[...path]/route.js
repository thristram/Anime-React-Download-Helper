import { NextResponse } from 'next/server';
import { getAhsBaseUrl } from '@/server/aks/ahsServerClient';
import { getServerAuthContext } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_PREFIXES = new Set(['anime', 'collection', 'downloads', 'me']);

async function proxyToAhs(request, context) {
  const auth = await getServerAuthContext();
  if (auth.oidcEnabled && !auth.authenticated) {
    return NextResponse.json(
      { success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' },
      { status: 401 }
    );
  }

  const params = await context.params;
  const segments = Array.isArray(params?.path) ? params.path : [];
  if (segments.length === 0 || !ALLOWED_PREFIXES.has(segments[0])) {
    return NextResponse.json(
      { success: false, message: 'Forbidden AHS proxy path' },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const targetUrl = `${getAhsBaseUrl()}/api/${segments.map(encodeURIComponent).join('/')}${url.search}`;

  const headers = { 'Content-Type': 'application/json' };
  if (auth.oidcEnabled && auth.bearerToken) {
    headers.Authorization = `Bearer ${auth.bearerToken}`;
  } else if (auth.devCustomerId) {
    headers['Customer-Id'] = auth.devCustomerId;
  }

  const method = request.method.toUpperCase();
  const fetchOptions = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') {
    const rawBody = await request.text();
    if (rawBody) {
      fetchOptions.body = rawBody;
    }
  }

  try {
    const upstream = await fetch(targetUrl, fetchOptions);
    const text = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'application/json';
    return new NextResponse(text, {
      status: upstream.status,
      headers: { 'Content-Type': contentType },
    });
  } catch (error) {
    console.error('[bff] AHS proxy error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to reach AnimeHostService', error: error.message },
      { status: 502 }
    );
  }
}

export const GET = proxyToAhs;
export const POST = proxyToAhs;
export const PUT = proxyToAhs;
export const DELETE = proxyToAhs;
