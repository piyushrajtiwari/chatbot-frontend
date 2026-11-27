import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { authApi, request, authenticatedRequest } from '../src/lib/api.js'
const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })
const response = (status, data) => ({ ok: status < 400, status, json: async () => data })
test('login and reset use backend form fields and cookies', async () => {
  const calls = []
  globalThis.fetch = async (...args) => { calls.push(args); return response(200, { message: 'ok' }) }
  await authApi.login('a@example.com', 'pass&word')
  await authApi.reset('test-token', 'New&Password1!')
  assert.equal(calls[0][0], '/auth/user_login')
  assert.equal(calls[0][1].body.get('username'), 'a@example.com')
  assert.equal(calls[0][1].body.get('password'), 'pass&word')
  assert.equal(calls[0][1].credentials, 'include')
  assert.equal(calls[1][1].body.get('new_password'), 'New&Password1!')
})
test('registration and recovery send JSON', async () => {
  const calls = []
  globalThis.fetch = async (...args) => { calls.push(args); return response(200, { message: 'ok' }) }
  await authApi.register({ name: 'Alex', email: 'a@example.com', password: 'Password1!' })
  await authApi.forgot('a@example.com')
  assert.equal(JSON.parse(calls[0][1].body).name, 'Alex')
  assert.deepEqual(JSON.parse(calls[1][1].body), { email: 'a@example.com' })
})
test('expired session refreshes and retries once', async () => {
  const paths = []
  globalThis.fetch = async path => { paths.push(path); return response(paths.length === 1 ? 401 : 200, { id: 'user' }) }
  assert.deepEqual(await authApi.me(), { id: 'user' })
  assert.deepEqual(paths, ['/auth/me', '/auth/refresh', '/auth/me'])
})
test('failed refresh stops without a retry loop', async () => {
  let calls = 0
  globalThis.fetch = async () => { calls++; return response(401, { detail: 'Session expired' }) }
  await assert.rejects(authenticatedRequest('/auth/me'), /Session expired/)
  assert.equal(calls, 2)
})
test('validation and network failures have useful messages', async () => {
  globalThis.fetch = async () => response(422, { detail: [{ msg: 'Invalid email' }] })
  await assert.rejects(request('/auth/user_registration'), /Invalid email/)
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(request('/auth/me'), /Unable to connect/)
})
