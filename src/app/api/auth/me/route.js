import { NextResponse } from 'next/server';
import { getServerAuthContext } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await getServerAuthContext();
  // Never return bearerToken to browser JavaScript.
  return NextResponse.json({
    oidcEnabled: auth.oidcEnabled,
    authenticated: auth.authenticated,
    user: auth.user,
  });
}
