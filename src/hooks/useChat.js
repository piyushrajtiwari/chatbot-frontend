import { useCallback, useEffect, useRef, useState } from 'react';
import { getChatHistory, getChats, streamChat } from '../lib/chatApi';
import { useAbort } from './useAbort';

function toChats(list) {
  if (!Array.isArray(list)) throw new Error('Invalid chat list');
  return list.filter(chat => typeof chat?.id === 'string')
    .map(chat => ({ id: chat.id, title: chat.title || 'New Chat' }));
}

function toMessages(data) {
  if (!Array.isArray(data)) throw new Error('Invalid chat history');
  return data.flatMap((message, index) => {
    if (!['human', 'ai'].includes(message?.type)) return [];
    const content = textContent(message.content);
    return content ? [{ id: `history-${index}`, role: message.type === 'human' ? 'user' : 'assistant', content }] : [];
  });
}

function textContent(content) {
  if (Array.isArray(content)) {
    return content.map(part => typeof part === 'string' ? part : part?.text || '').join('');
  }
  return typeof content === 'string' ? content : '';
}

function createView(locationKey, threadId) {
  return { locationKey, loading: Boolean(threadId), failed: false, error: '', messages: [], newThreadId: null };
}

export function useChat(userId, threadId, locationKey, navigate, inputRef) {
  const [chats, setChats] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [view, setView] = useState(() => createView(locationKey, threadId));
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const abort = useAbort();
  const activeThread = useRef(null);
  const queue = useRef([]);
  const pumpFrame = useRef(null);
  const pumpDone = useRef(false);
  const pumpStopped = useRef(false);
  const replyId = useRef(null);
  if (view.locationKey !== locationKey) {
    // The first send opens its own URL while the optimistic messages are already on screen.
    setView(view.newThreadId && view.newThreadId === threadId
      ? { ...view, locationKey, newThreadId: null }
      : createView(locationKey, threadId));
    setInput('');
  }

  useEffect(() => {
    let active = true;
    getChats().then(data => {
      if (!active) return;
      const list = toChats(data);
      const listedIds = new Set(list.map(chat => chat.id));
      setChats(previous => [...previous.filter(chat => !listedIds.has(chat.id)), ...list]);
    }).catch(() => {
      if (!active) return;
      setError('Unable to load your chats. Refresh the page to try again.');
    }).finally(() => {
      if (active) setListLoading(false);
    });
    return () => { active = false; };
  }, [userId]);

  const { loading, messages } = view;
  const canSend = !loading && !view.failed;
  const activeThreadId = threadId ?? view.newThreadId;

  useEffect(() => {
    if (!loading || !threadId) return;
    const controller = new AbortController();
    const updateView = update => {
      if (controller.signal.aborted) return;
      setView(current => current.locationKey === locationKey ? { ...current, ...update, loading: false } : current);
    };
    getChatHistory(threadId, controller.signal).then(data => {
      updateView({ messages: toMessages(data) });
    }).catch(() => {
      updateView({ failed: true, error: 'Unable to load this chat. Select it again to retry.' });
    });
    return () => controller.abort();
  }, [loading, locationKey, threadId]);

  const updateAssistant = useCallback((id, update) => {
    setView(current => ({
      ...current,
      messages: current.messages.map(message => message.id === id ? update(message) : message),
    }));
  }, []);

  const stopPump = useCallback(() => {
    pumpStopped.current = true;
    queue.current = [];
    if (pumpFrame.current !== null) cancelAnimationFrame(pumpFrame.current);
    pumpFrame.current = null;
  }, []);

  const startPump = useCallback(() => {
    if (pumpFrame.current !== null || pumpStopped.current) return;
    const pump = () => {
      pumpFrame.current = null;
      if (pumpStopped.current) return;
      const id = replyId.current;
      if (id && queue.current.length) {
        const count = queue.current.length > 400 ? 8 : queue.current.length >= 100 ? 3 : 1;
        const chunk = queue.current.splice(0, count).join('');
        updateAssistant(id, message => ({ ...message, content: message.content + chunk, status: 'streaming' }));
      }
      if (queue.current.length || pumpDone.current) {
        if (pumpDone.current) {
          if (queue.current.length) {
            const remainder = queue.current.splice(0).join('');
            if (id) updateAssistant(id, message => ({ ...message, content: message.content + remainder }));
          }
          if (id) updateAssistant(id, message => ({ ...message, status: 'done' }));
          pumpDone.current = false;
          setStreaming(false);
          setIsLoading(false);
          requestAnimationFrame(() => inputRef?.current?.focus());
          return;
        }
        pumpFrame.current = requestAnimationFrame(pump);
      }
    };
    pumpFrame.current = requestAnimationFrame(pump);
  }, [inputRef, updateAssistant]);

  const stop = useCallback(() => {
    abort.abort();
    stopPump();
    const id = replyId.current;
    if (id) updateAssistant(id, message => ({ ...message, status: 'stopped' }));
    setStreaming(false);
    setIsLoading(false);
  }, [abort, stopPump, updateAssistant]);

  useEffect(() => {
    if (activeThread.current && activeThread.current !== activeThreadId && streaming) stop();
  }, [activeThreadId, streaming, stop]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || streaming || !canSend) return;
    const id = activeThreadId ?? crypto.randomUUID();
    const firstMessage = text.slice(0, 60);
    const title = messages.length || chats.some(chat => chat.id === id) ? undefined : firstMessage;
    const assistantId = crypto.randomUUID();
    const controller = abort.begin();
    activeThread.current = id;
    replyId.current = assistantId;
    queue.current = [];
    pumpStopped.current = false;
    pumpDone.current = false;
    setError('');
    setStreaming(true);
    setIsLoading(true);
    setInput('');
    const additions = [
      { id: crypto.randomUUID(), role: 'user', content: text },
      { id: assistantId, role: 'assistant', content: '', status: 'streaming' },
    ];
    setView(current => ({
      ...current,
      newThreadId: threadId ? null : id,
      messages: [...current.messages, ...additions],
    }));
    const sidebarTitle = messages.find(message => message.role === 'user')?.content.slice(0, 60) || firstMessage;
    setChats(previous => previous.some(chat => chat.id === id) ? previous : [{ id, title: sidebarTitle }, ...previous]);
    if (!threadId) navigate(`/chat/${encodeURIComponent(id)}`, { replace: true });

    try {
      await streamChat({ threadId: id, message: text, title, signal: controller.signal,
        onToken: token => {
          if (controller.signal.aborted || pumpStopped.current) return;
          setIsLoading(false);
          queue.current.push(...Array.from(textContent(token)));
          startPump();
        },
      });
      if (!controller.signal.aborted) {
        pumpDone.current = true;
        startPump();
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        stopPump();
        updateAssistant(assistantId, message => ({ ...message, status: 'error' }));
        setError(err instanceof TypeError ? 'Unable to connect. Check your connection and try again.' : err.message);
        setStreaming(false);
        setIsLoading(false);
      }
    } finally {
      abort.clear(controller);
    }
  }, [abort, activeThreadId, canSend, chats, input, messages, navigate, startPump, stopPump, streaming, threadId, updateAssistant]);

  function clearError() {
    setError('');
    setView(current => current.error ? { ...current, error: '' } : current);
  }
  return {
    threadId: activeThreadId, chats, messages, input, setInput, streaming, isLoading, error: view.error || error,
    send, stop, clearError, listLoading, loading, canSend,
  };
}
