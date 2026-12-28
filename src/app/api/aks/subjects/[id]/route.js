import { NextResponse } from 'next/server';
import aksClient from '@/server/aks/aksClient';
import { buildAhsAuthHeaders, fetchPreference } from '@/server/aks/ahsServerClient';
import { mapAksSubjectWithPreference } from '@/server/aks/animeMapper';
import { getServerAuthContext } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  try {
    const auth = await getServerAuthContext();
    if (auth.oidcEnabled && !auth.authenticated) {
      return NextResponse.json({ success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' }, { status: 401 });
    }

    const params = await context.params;
    const id = String(params?.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, message: 'Subject ID is required' }, { status: 400 });
    }
    const { searchParams } = new URL(request.url);
    const include = searchParams.get('include')
      ? searchParams.get('include').split(',').map((s) => s.trim()).filter(Boolean)
      : ['episodes', 'work'];
    const refresh = searchParams.get('refresh') || 'auto';
    const authHeaders = buildAhsAuthHeaders(auth);

    const [subjResp, pref] = await Promise.all([
      aksClient.getSubject(id, { include, refresh, bearerToken: auth.bearerToken || undefined }),
      fetchPreference(id, { authHeaders }).catch((err) => {
        console.warn('BFF failed to fetch single AHS preference, continuing with defaults:', err.message);
        return null;
      }),
    ]);

    const subject = subjResp?.data;
    if (!subject) {
      return NextResponse.json({ success: false, message: `Anime not found: ${id}` }, { status: 404 });
    }
    const data = mapAksSubjectWithPreference(subject, pref);
    return NextResponse.json({ success: true, message: 'Success', data });
  } catch (error) {
    console.error('BFF /api/aks/subjects/[id] failed:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve anime from AKS', error: error.message },
      { status: error.response?.status || 502 }
    );
  }
}
