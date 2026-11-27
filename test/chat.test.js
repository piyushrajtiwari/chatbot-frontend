import test from 'node:test';
import assert from 'node:assert/strict';
import { readNDJSON } from '../src/lib/ndjson.js';
import { getChatHistory, streamChat } from '../src/lib/chatApi.js';

const encoder = new TextEncoder();
function stream(text, chunkSize = 1) {
  const bytes = encoder.encode(text);
  return new ReadableStream({ start(controller) {
    for (let i = 0; i < bytes.length; i += chunkSize) controller.enqueue(bytes.slice(i, i + chunkSize));
    controller.close();
  } });
}

test('NDJSON handles split UTF-8, split records, blank lines and final record without newline', async () => {
  const tokens = [];
  await readNDJSON(stream('\n{"type":"token","content":"Hello 🌍"}\r\n{"type":"token","content":" café"}\n{"type":"done"}'), token => tokens.push(token));
  assert.equal(tokens.join(''), 'Hello 🌍 café');
});

test('NDJSON consumes multiple records in a single chunk', async () => {
  const tokens = [];
  await readNDJSON(stream('{"type":"token","content":"a"}\n{"type":"token","content":"b"}\n{"type":"done"}\n', 1000), token => tokens.push(token));
  assert.equal(tokens.join(''), 'ab');
});

test('truncated streams fail instead of pretending completion', async () => {
  await assert.rejects(readNDJSON(stream('{"type":"token","content":"partial"}\n'), () => {}), /before the response finished/);
});

test('provider errors are not exposed and reader is unlocked', async () => {
  const body = stream('{"type":"error","content":"private database details"}\n');
  await assert.rejects(readNDJSON(body, () => {}), error => !error.message.includes('private') && /could not finish/.test(error.message));
  assert.equal(body.locked, false);
});

test('malformed records fail cleanly', async () => {
  await assert.rejects(readNDJSON(stream('not-json\n'), () => {}), /interrupted/);
});

test('current chat history uses the encoded thread ID and authenticated request', async t => {
  const { signal } = new AbortController();
  const history = [{ type: 'human', content: 'Hello' }, { type: 'ai', content: 'Hi!' }];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/chat/current-chat/thread%3Aone');
    assert.equal(options.credentials, 'include');
    assert.equal(options.signal, signal);
    assert.equal(options.cache, 'no-store');
    return Response.json(history);
  });
  assert.deepEqual(await getChatHistory('thread:one', signal), history);
});

test('chat sends backend contract, cookies and abort signal', async t => {
  const abort = new AbortController();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/chat/chat-message');
    assert.deepEqual(JSON.parse(options.body), { thread_id: 'frontend-uuid', messages: 'Hello' });
    assert.equal(options.credentials, 'include');
    assert.equal(options.signal, abort.signal);
    return new Response(stream('{"type":"done"}\n'));
  });
  await streamChat({ threadId: 'frontend-uuid', message: 'Hello', signal: abort.signal, onToken() {} });
});

test('expired auth refreshes once before opening stream', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (calls.length === 1) return new Response('{}', { status: 401 });
    if (url === '/auth/refresh') return Response.json({ access_token: 'test' });
    return new Response(stream('{"type":"done"}\n'));
  });
  await streamChat({ threadId: 'id', message: 'Hello', signal: new AbortController().signal, onToken() {} });
  assert.deepEqual(calls, ['/chat/chat-message', '/auth/refresh', '/chat/chat-message']);
});

test('AbortController stops an in-flight response', async t => {
  const abort = new AbortController();
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => new Response(new ReadableStream({
    start(controller) { signal.addEventListener('abort', () => controller.error(signal.reason), { once: true }); },
  })));
  const pending = streamChat({ threadId: 'id', message: 'Hello', signal: abort.signal, onToken() {} });
  abort.abort();
  await assert.rejects(pending, error => error.name === 'AbortError');
});
