import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createLoginTransaction,
  createSession,
  readLoginTransaction,
  readSession,
  selectJwtBearerToken,
} from '../src/server/auth/session.js';
import { safeReturnTo } from '../src/server/auth/oidcConfig.js';

const SECRET = 'test-session-secret-that-is-at-least-32-chars-long';

test('session JWE seals and unseals user data and rejects tampering or wrong secret', async () => {
  const sealed = await createSession(
    {
      issuer: 'https://auth.example.com/api/auth',
      subject: 'user-123',
      email: 'u@example.com',
      name: 'User',
      bearerToken: 'aaa.bbb.ccc',
    },
    SECRET
  );
  assert.ok(sealed.split('.').length === 5, 'expected compact JWE');

  const decoded = await readSession(sealed, SECRET);
  assert.equal(decoded.subject, 'user-123');
  assert.equal(decoded.bearerToken, 'aaa.bbb.ccc');

  assert.equal(await readSession(sealed, 'another-secret-with-more-than-thirty-two-chars'), null);
  assert.equal(await readSession(`${sealed}x`, SECRET), null);
});

test('login transaction cookie roundtrips and isolates audience from session cookie', async () => {
  const txToken = await createLoginTransaction(
    { state: 'st1', nonce: 'nc1', codeVerifier: 'ver1', returnTo: '/' },
    SECRET
  );
  const tx = await readLoginTransaction(txToken, SECRET);
  assert.deepEqual(tx, { state: 'st1', nonce: 'nc1', codeVerifier: 'ver1', returnTo: '/' });
  // Cross-audience confusion must fail
  assert.equal(await readSession(txToken, SECRET), null);
});

test('selectJwtBearerToken prefers JWT access_token, falls back to id_token', () => {
  assert.equal(selectJwtBearerToken({ access_token: 'a.b.c', id_token: 'x.y.z' }), 'a.b.c');
  assert.equal(selectJwtBearerToken({ access_token: 'opaque-tok', id_token: 'x.y.z' }), 'x.y.z');
  assert.equal(selectJwtBearerToken({ access_token: 'opaque-tok' }), 'opaque-tok');
});

test('safeReturnTo rejects open redirects', () => {
  assert.equal(safeReturnTo('/foo?bar=1'), '/foo?bar=1');
  assert.equal(safeReturnTo('//evil.com'), '/');
  assert.equal(safeReturnTo('https://evil.com'), '/');
  assert.equal(safeReturnTo('/\\evil'), '/');
  assert.equal(safeReturnTo(null), '/');
});
