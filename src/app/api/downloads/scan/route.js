import { NextResponse } from 'next/server';
import { buildAhsAuthHeaders } from '@/server/aks/ahsServerClient';
import { getServerAuthContext } from '@/server/auth/session';
import { scanDownloadFolder } from '@/server/downloads/scanService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const auth = await getServerAuthContext();
    if (auth.oidcEnabled && !auth.authenticated) {
      return NextResponse.json(
        { success: false, code: 'AUTH_REQUIRED', message: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = (await request.json()) || {};
    const result = await scanDownloadFolder(
      {
        sourcePath: body.sourcePath || process.env.DOWNLOADS_PATH || '',
        remotePath: body.remotePath || '',
        storagePath: body.storagePath || '',
        archivePath: body.archivePath || '',
        storageNSFWPath: body.storageNSFWPath || '',
        remoteIncomingPath: body.remoteIncomingPath || '',
        remoteTempPath: body.remoteTempPath || '',
        archiveTempPath: body.archiveTempPath || '',
      },
      {
        bearerToken: auth.bearerToken || undefined,
        ahsAuthHeaders: buildAhsAuthHeaders(auth),
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Success',
      count: result.files.length,
      data: result,
    });
  } catch (error) {
    const status = error.status || 500;
    return NextResponse.json(
      {
        success: false,
        message: status === 400 ? error.message : 'Failed to list downloads',
        error: error.message,
      },
      { status }
    );
  }
}
