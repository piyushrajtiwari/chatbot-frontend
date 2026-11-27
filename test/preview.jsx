// Development-only visual fixture. No real account, API calls, or production entry imports.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ChatPage from '../src/pages/ChatPage';
import '../src/index.css';
import '../src/App.css';

const encoder = new TextEncoder();
window.fetch = async (_url, { signal, body }) => {
  if (!body) return Response.json([]);
  const { messages, thread_id } = JSON.parse(body);
  if (!thread_id || !messages) return new Response('{}', { status: 422 });
  let timer;
  let index = 0;
  const words = 'Let’s give that idea a little room to grow. Start with the person you want to help, and the problem you want to solve.\n\nWhat would a small, useful first version look like?'.split(' ');
  return new Response(new ReadableStream({
    start(controller) {
      const stop = () => { clearTimeout(timer); controller.error(signal.reason); };
      signal.addEventListener('abort', stop, { once: true });
      const tick = () => {
        if (index < words.length) {
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'token', content: `${index ? ' ' : ''}${words[index++]}` }) + '\n'));
          timer = setTimeout(tick, 150);
        } else {
          controller.enqueue(encoder.encode('{"type":"done"}\n'));
          signal.removeEventListener('abort', stop);
          controller.close();
        }
      };
      timer = setTimeout(tick, 2000);
    },
    cancel() { clearTimeout(timer); },
  }), { headers: { 'Content-Type': 'application/x-ndjson' } });
};

const mobile = new URLSearchParams(location.search).has('mobile');
createRoot(document.getElementById('root')).render(mobile ?
  <iframe title="Mobile chat preview" src="/test/preview.html?frame" style={{ width: 390, height: 844, border: 0, display: 'block', margin: '20px auto' }} /> :
  <React.StrictMode><MemoryRouter initialEntries={['/chat']}><Routes><Route path="/chat/:threadId?" element={<ChatPage auth={{ user: { id: 'visual-test-user', name: 'Alex Morgan' }, logout: async () => {} }} />} /></Routes></MemoryRouter></React.StrictMode>);
