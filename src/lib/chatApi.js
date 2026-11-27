import { ApiError, authenticatedRequest, refreshSession } from './api.js';
import { readNDJSON } from './ndjson.js';

const base = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');

export function getChats() {
  return authenticatedRequest('/chat/chats');
}

export function getChatHistory(threadId, signal) {
  return authenticatedRequest(`/chat/current-chat/${encodeURIComponent(threadId)}`, { signal, cache: 'no-store' });
}

export async function streamChat({ threadId, message, title, signal, onToken }) {
  const send = () => fetch(`${base}/chat/chat-message`, {
    method: 'POST', credentials: 'include', signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    // title is only set for the first message of a new chat; undefined is left out of the JSON.
    body: JSON.stringify({ thread_id: threadId, messages: message, title }),
  });
  let response = await send();
  if (response.status === 401) {
    await response.body?.cancel();
    await refreshSession();
    signal.throwIfAborted();
    response = await send();
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new ApiError(response.status === 401 ? 'Your session has expired. Please sign in again.' :
      response.status === 503 ? 'MainChatbot is getting ready. Please try again shortly.' :
      'Unable to send your message. Please try again.', response.status);
  }
  await readNDJSON(response.body, onToken);
}
