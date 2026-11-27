export async function readNDJSON(body, onEvent) {
  if (!body) throw new Error('Streaming is unavailable. Please try again.');
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let completed = false;
  function consume(line) {
    if (!line.trim()) return;
    let event;
    try { event = JSON.parse(line); }
    catch { throw new Error('The response was interrupted. Please start a new message.'); }
    if (event.type === 'error') throw new Error(typeof event.content === 'string' ? event.content : 'MainChatbot could not finish this response. Please try again.');
    if (event.type === 'done') completed = true;
    else if (event.type === 'token' && typeof event.content === 'string') onEvent(event.content);
  }
  try {
    while (!completed) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let newline;
      while (!completed && (newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        consume(line);
      }
      if (done) {
        if (!completed) consume(buffer);
        if (!completed) throw new Error('Connection ended before the response finished.');
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
