import { NextResponse } from 'next/server';
import { scanDownloadFolder } from '@/server/downloads/scanService';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = (await request.json()) || {};
    const result = await scanDownloadFolder({
      sourcePath: body.sourcePath || process.env.DOWNLOADS_PATH || '',
      remotePath: body.remotePath || '',
      storagePath: body.storagePath || '',
      archivePath: body.archivePath || '',
      storageNSFWPath: body.storageNSFWPath || '',
      remoteIncomingPath: body.remoteIncomingPath || '',
      remoteTempPath: body.remoteTempPath || '',
      archiveTempPath: body.archiveTempPath || '',
    });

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
