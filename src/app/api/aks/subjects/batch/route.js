import { NextResponse } from 'next/server';
import aksClient from '@/server/aks/aksClient';
import { fetchPreferencesBulk } from '@/server/aks/ahsServerClient';
import { mapAksSubjectWithPreference } from '@/server/aks/animeMapper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawIds = Array.isArray(body?.ids) ? body.ids : [];
    const ids = [...new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))];
    if (ids.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Success',
        count: 0,
        data: [],
        missing: [],
        redirects: {},
      });
    }

    const include = Array.isArray(body?.include) ? body.include : ['episodes', 'work'];
    const refresh = body?.refresh;

    const [batchResp, prefsById] = await Promise.all([
      aksClient.batchSubjects(ids, { include, refresh }),
      fetchPreferencesBulk(ids).catch((err) => {
        console.warn('BFF failed to fetch AHS preferences, continuing with defaults:', err.message);
        return new Map();
      }),
    ]);

    const items = batchResp?.data?.items || {};
    const missing = batchResp?.data?.missing || [];
    const redirects = batchResp?.data?.redirects || {};

    const data = Object.entries(items)
      .map(([canonicalId, subject]) => mapAksSubjectWithPreference(subject, prefsById.get(canonicalId) || null))
      .filter(Boolean);

    return NextResponse.json({
      success: true,
      message: 'Success',
      count: data.length,
      data,
      missing,
      redirects,
    });
  } catch (error) {
    console.error('BFF /api/aks/subjects/batch failed:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve bulk anime from AKS', error: error.message },
      { status: error.response?.status || 502 }
    );
  }
}
