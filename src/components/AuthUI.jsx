import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
export function Link({
  href,
  children,
  className = ''
}) {
  return <RouterLink to={href} className={className}>{children}</RouterLink>;
}
export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-3 text-lg font-semibold tracking-tight text-heading">
      <img src="/mainchat-logo.svg" width="40" height="40" alt="" className="size-10 shrink-0" />
      <span>MainChatbot</span>
    </Link>
  );
}
export function Field({
  label,
  name,
  type = 'text',
  hint,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  return <div className="space-y-2"><label className="block text-sm font-medium text-heading" htmlFor={name}>{label}</label><div className="relative"><input className={`input ${password ? 'pr-20' : ''}`} id={name} name={name} type={password && visible ? 'text' : type} aria-describedby={hint ? `${name}-hint` : undefined} {...props} />{password && <button className="absolute inset-y-0 right-3 text-xs font-medium text-muted hover:text-heading" type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>}</div>{hint && <p id={`${name}-hint`} className="text-xs leading-5 text-muted">{hint}</p>}</div>;
}
export function Notice({
  children,
  error = false
}) {
  return <div role={error ? 'alert' : 'status'} className={`rounded-xl border p-4 text-sm leading-6 ${error ? 'border-red-400/40 bg-red-500/5 text-error' : 'border-border bg-panel text-heading'}`}>{children}</div>;
}
export function AuthLayout({
  children
}) {
  return <div className="h-dvh overflow-hidden bg-page lg:grid lg:grid-cols-2 lg:grid-rows-1"><aside className="relative hidden min-h-0 flex-col overflow-y-auto border-r border-border bg-panel px-12 py-8 lg:flex xl:px-16"><Brand /><div className="my-auto py-6"><span className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-accent"><span className="size-1.5 rounded-full bg-accent" />A little curiosity. Endless possibilities.</span><h2 className="max-w-lg text-[length:clamp(2rem,6.5vh,3.75rem)] font-semibold leading-[1.13] tracking-[-.045em] text-heading">Big ideas start<br />with a simple<br /><span className="text-accent">conversation.</span></h2><p className="mt-4 max-w-sm text-base leading-7 text-muted">A space to ask, explore, and think things through. Make room for your next idea.</p><div className="mt-6 max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-soft)] [@media(max-height:620px)]:hidden"><div className="mb-5 flex items-center gap-2 text-xs text-muted"><span className="size-2 rounded-full bg-accent" /> A conversation starter</div><div className="ml-8 rounded-xl rounded-br-sm bg-accent-soft p-3 text-sm text-heading">I have an idea. Where do I start?</div><div className="mt-4 flex items-start gap-3"><span className="mt-1 text-accent" aria-hidden="true">✳</span><p className="text-sm leading-6 text-muted">Start with a question.<br />See where it takes you.</p></div></div></div><p className="text-xs text-muted">YOUR IDEAS. YOUR NEXT CHAPTER.</p></aside><div className="flex h-full min-h-0 flex-col"><header className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-6 py-3 sm:px-10 lg:justify-end"><div className="lg:hidden"><Brand /></div><span className="hidden text-xs text-muted sm:inline">Your space to think.</span></header><main className="flex min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-12"><div className="m-auto w-full max-w-[448px] rounded-2xl border border-border bg-surface px-6 py-5 shadow-[var(--shadow-soft)]">{children}</div></main><footer className="shrink-0 px-6 py-3 text-center text-xs text-muted">MainChatbot · Made for curious minds</footer></div></div>;
}
