import { NextResponse } from 'next/server';
import aksClient from '@/server/aks/aksClient';
import { mapAksEpisode } from '@/server/aks/animeMapper';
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
    const types = searchParams.get('types')
      ? searchParams.get('types').split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const refresh = searchParams.get('refresh') || 'auto';

    const resp = await aksClient.getEpisodes(id, {
      types,
      refresh,
      bearerToken: auth.bearerToken || undefined,
    });
    const rawEpisodes = resp?.data?.episodes || [];
    const data = rawEpisodes
      .map(mapAksEpisode)
      .filter((ep) => [0, 1, 2, 3, 4, 5, 6].includes(ep.type));

    return NextResponse.json({
      success: true,
      message: 'Success',
      count: data.length,
      data,
    });
  } catch (error) {
    console.error('BFF /api/aks/subjects/[id]/episodes failed:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve episodes from AKS', error: error.message },
      { status: error.response?.status || 502 }
    );
  }
}
