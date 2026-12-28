import { NextResponse } from 'next/server';
import aksClient from '@/server/aks/aksClient';
import { getServerAuthContext } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request, context) {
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
    const body = await request.json().catch(() => ({}));
    const reqOpts = { bearerToken: auth.bearerToken || undefined };
    let externalRefs = null;

    if (body.tmdbId !== undefined && body.tmdbId !== null && String(body.tmdbId).trim() !== '') {
      const entityType = String(body.format || '').toUpperCase() === 'MOVIE' ? 'movie' : 'tv';
      const payload = {
        provider: 'tmdb',
        entityType,
        externalId: String(body.tmdbId).trim(),
        status: 'MANUAL_PINNED',
      };
      if (body.tmdbSeasonId !== undefined && body.tmdbSeasonId !== null && String(body.tmdbSeasonId).trim() !== '') {
        const sNum = Number(body.tmdbSeasonId);
        if (Number.isFinite(sNum)) payload.seasonNumber = sNum;
      }
      if (body.tmdbEpisodeOffset !== undefined && body.tmdbEpisodeOffset !== null && String(body.tmdbEpisodeOffset).trim() !== '') {
        const offset = Number(body.tmdbEpisodeOffset);
        if (Number.isFinite(offset)) payload.episodeOffset = offset;
      }
      const resp = await aksClient.upsertMapping(id, payload, reqOpts);
      externalRefs = resp?.data?.externalRefs || externalRefs;
    }

    if (body.mikananiId !== undefined && body.mikananiId !== null && String(body.mikananiId).trim() !== '') {
      const resp = await aksClient.upsertMapping(
        id,
        {
          provider: 'mikanani',
          entityType: 'bangumi',
          externalId: String(body.mikananiId).trim(),
          status: 'MANUAL_PINNED',
        },
        reqOpts
      );
      externalRefs = resp?.data?.externalRefs || externalRefs;
    }

    return NextResponse.json({
      success: true,
      message: 'Success',
      data: {
        subjectId: id,
        externalRefs: externalRefs || [],
      },
    });
  } catch (error) {
    console.error('BFF /api/aks/subjects/[id]/mappings failed:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update external mappings in AKS', error: error.message },
      { status: error.response?.status || 502 }
    );
  }
}
