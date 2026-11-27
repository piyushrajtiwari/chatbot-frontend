import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Brand } from '../components/AuthUI';
import LogoLoader from '../components/LogoLoader';
import { useChat } from '../hooks/useChat';
import ReactMarkdown from 'react-markdown';
import './ChatPage.css';

function Icon({ name }) {
  const paths = { plus: 'M12 5v14M5 12h14', arrow: 'M12 19V5m-6 6 6-6 6 6',
    menu: 'M4 6h16M4 12h16M4 18h16', close: 'm6 6 12 12M6 18 18 6',
    chat: 'M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5Z', copy: 'M8 8h12v13H8zM16 8V4H4v13h4',
    logout: 'M9 5H4v14h5m5-14 7 7-7 7M8 12h13' };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function ChatPage({ auth }) {
  const navigate = useNavigate();
  const { threadId } = useParams();
  const { key: locationKey } = useLocation();
  const input = useRef(null);
  const chat = useChat(auth.user.id, threadId, locationKey, navigate, input);
  const [sidebar, setSidebar] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const scroll = useRef(null);
  const stickToBottom = useRef(true);
  const selected = chat.chats.find(item => item.id === chat.threadId);
  useEffect(() => { document.title = `${selected?.title || 'New conversation'} | MainChatbot`; }, [selected?.title]);
  useEffect(() => { stickToBottom.current = true; }, [locationKey]);
  useEffect(() => {
    if (stickToBottom.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [chat.messages]);
  useEffect(() => {
    if (input.current) {
      input.current.style.height = 'auto';
      input.current.style.height = `${Math.min(input.current.scrollHeight, 180)}px`;
    }
  }, [chat.input]);
  useEffect(() => {
    if (!sidebar) return;
    const close = event => { if (event.key === 'Escape') setSidebar(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [sidebar]);
  function openChat(id) {
    setSidebar(false);
    // Only stop a live reply, so a finished one is not relabelled as stopped.
    if (chat.streaming) chat.stop();
    chat.clearError(); chat.setInput('');
    stickToBottom.current = true;
    navigate(id ? `/chat/${encodeURIComponent(id)}` : '/chat', { replace: id === chat.threadId });
    input.current?.focus();
  }
  function submit(event) {
    event.preventDefault();
    if (!chat.input.trim() || chat.streaming || !chat.canSend) return;
    stickToBottom.current = true;
    void chat.send();
    input.current?.focus();
  }
  async function logout() {
    setSigningOut(true); setLogoutError(''); if (chat.streaming) chat.stop();
    try { await auth.logout(); navigate('/login'); }
    catch (err) { setLogoutError(err.message); }
    finally { setSigningOut(false); }
  }
  return <div className="chat-app">
    {sidebar && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebar(false)} />}
    <aside id="chat-sidebar" className={`chat-sidebar ${sidebar ? 'is-open' : ''}`} aria-label="Conversations">
      <div className="sidebar-brand"><Brand /><button className="icon-button mobile-only" onClick={() => setSidebar(false)} aria-label="Close navigation"><Icon name="close" /></button></div>
      <button className="new-chat-button" onClick={() => openChat()}><Icon name="plus" /><span>New Chat</span><span className="new-chat-symbol" aria-hidden="true">↗</span></button>
      <div className="sidebar-section-label">YOUR CONVERSATIONS</div>
      <nav className="conversation-list" aria-label="Chat history">
        {chat.chats.length ? chat.chats.map(item => <button key={item.id} onClick={() => openChat(item.id)} aria-current={item.id === chat.threadId ? 'page' : undefined} className={`conversation-link ${item.id === chat.threadId ? 'selected' : ''}`}><Icon name="chat" /><span>{item.title}</span></button>) : <p className="sidebar-empty">{chat.listLoading ? 'Loading chats…' : 'Start a new conversation'}</p>}
      </nav>
      <div className="sidebar-bottom"><p className="history-note">Your chats are saved to your account.</p><div className="user-profile"><span className="user-avatar">{auth.user.name?.slice(0, 1).toUpperCase()}</span><div><strong>{auth.user.name}</strong><span>Your personal workspace</span></div><button className="icon-button" title="Sign out" aria-label="Sign out" disabled={signingOut} onClick={logout}><Icon name="logout" /></button></div></div>
    </aside>
    <main className="chat-main">
      <header className="chat-header"><div className="chat-header-title"><button className="icon-button mobile-only" aria-label="Open navigation" aria-controls="chat-sidebar" aria-expanded={sidebar} onClick={() => setSidebar(true)}><Icon name="menu" /></button><span>MainChatbot</span><span className="chat-header-divider">/</span><span className="chat-header-subtitle">{selected?.title || 'New conversation'}</span></div><span className="workspace-badge"><span /> Your space to think</span></header>
      <div className="chat-scroll" ref={scroll} onScroll={event => { const el = event.currentTarget; stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100; }}>
        {chat.loading ? <section className="chat-empty"><LogoLoader label="Loading chat" /></section> : chat.messages.length > 0 && <section className="chat-messages" aria-label="Conversation" aria-busy={chat.streaming}>{chat.messages.map(message => <article key={message.id} className={`chat-message ${message.role}`} aria-label={message.role === 'user' ? 'Your message' : 'MainChatbot response'}>
          {message.role === 'assistant' && <div className="message-author"><img src="/mainchat-logo.svg" width="24" height="24" alt="" /><span>MainChatbot</span></div>}
          {message.role === 'assistant' && !message.content && message.status === 'streaming' && chat.isLoading ? <LogoLoader label="Thinking" /> : <div className="message-content">{message.role === 'assistant' ? <ReactMarkdown components={{ pre: ({ children, ...props }) => <pre {...props}>{children}<button className="code-copy" type="button" onClick={() => navigator.clipboard.writeText(String(children).replace(/\n$/, '')).catch(() => {})} aria-label="Copy code">Copy</button></pre> }} >{message.content || (message.status === 'stopped' ? 'Response stopped.' : message.status === 'error' ? 'Couldn’t complete this response.' : '')}</ReactMarkdown> : message.content}{message.content && message.status === 'streaming' && <span className="stream-cursor" aria-hidden="true" />}</div>}
          {message.role === 'assistant' && message.content && <button className="copy-answer" type="button" onClick={() => navigator.clipboard.writeText(message.content).catch(() => {})} aria-label="Copy answer"><Icon name="copy" /> Copy</button>}
          {message.content && ['stopped', 'error'].includes(message.status) && <p className="message-status">{message.status === 'stopped' ? 'Response stopped' : 'Response interrupted'}</p>}
        </article>)}</section>}
      </div>
      <div className="composer-area">
        {(chat.error || logoutError) && <div className="chat-error" role="alert"><span>{chat.error || logoutError}</span><button onClick={() => { chat.clearError(); setLogoutError(''); }} aria-label="Dismiss error"><Icon name="close" /></button></div>}
        <form className="chat-composer" onSubmit={submit}><label className="sr-only" htmlFor="message">Message MainChatbot</label><textarea ref={input} id="message" rows="1" value={chat.input} onChange={event => chat.setInput(event.target.value)} placeholder="Ask me anything..." maxLength={20000} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submit(event); } }} /><div className="composer-toolbar"><span><span className="composer-spark" aria-hidden="true">✳</span> MainChatbot <span className="composer-hint">· Shift + Enter for a new line</span></span>{chat.streaming ? <button className="send-button stop-button" type="button" onClick={chat.stop} aria-label="Stop response"><span /></button> : <button className="send-button" type="submit" disabled={!chat.input.trim() || signingOut || !chat.canSend} aria-label="Send message"><Icon name="arrow" /></button>}</div></form>
        <p className="composer-footer">A space for ideas. Check important details.</p>
        <span className="sr-only" role="status">{chat.streaming ? 'MainChatbot is responding' : 'Ready for your message'}</span>
      </div>
    </main>
  </div>;
}
