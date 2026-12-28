import { NextResponse } from 'next/server';
import aksClient from '@/server/aks/aksClient';
import { mapAksSubjectWithPreference } from '@/server/aks/animeMapper';
import { getServerAuthContext } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const auth = await getServerAuthContext();
    if (auth.oidcEnabled && !auth.authenticated) {
      return NextResponse.json({ success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = String(searchParams.get('q') || '').trim();
    if (!query) {
      return NextResponse.json(
        { success: false, message: 'Query parameter q is required' },
        { status: 400 }
      );
    }
    const rawLimit = Number.parseInt(searchParams.get('limit') || '15', 10);
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 15, 1), 30);

    const resp = await aksClient.searchSubjects(query, {
      limit,
      fallback: 'live',
      bearerToken: auth.bearerToken || undefined,
    });
    const results = resp?.data?.results || [];
    const data = results.map((hit) => {
      const mapped = mapAksSubjectWithPreference({
        ...(hit.subject || {}),
        id: hit.id || hit.subject?.id,
      });
      return {
        ...mapped,
        searchScore: hit.score ?? 0,
        searchSource: hit.source || 'local',
      };
    }).filter(Boolean);

    return NextResponse.json({
      success: true,
      message: 'Success',
      count: data.length,
      data,
    });
  } catch (error) {
    console.error('BFF /api/aks/search failed:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to search anime in AKS', error: error.message },
      { status: error.response?.status || 502 }
    );
  }
}
