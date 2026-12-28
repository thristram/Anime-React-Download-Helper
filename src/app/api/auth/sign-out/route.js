import { NextResponse } from 'next/server';
import { cookieOptions, SESSION_COOKIE, TRANSACTION_COOKIE } from '@/server/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function clearAndRespond(request, redirect = false) {
  const response = redirect
    ? NextResponse.redirect(new URL('/', request.url))
    : NextResponse.json({ success: true });
  const opts = { ...cookieOptions(request.url), maxAge: 0 };
  response.cookies.set(SESSION_COOKIE, '', opts);
  response.cookies.set(TRANSACTION_COOKIE, '', opts);
  return response;
}

export async function POST(request) {
  return clearAndRespond(request, false);
}

export async function GET(request) {
  return clearAndRespond(request, true);
}
