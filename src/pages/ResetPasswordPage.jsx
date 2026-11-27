import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout, Field, Link, Notice } from '../components/AuthUI';
import { passwordHint, usePasswordReset } from '../hooks/usePasswordReset';

export default function ResetPasswordPage({ auth }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const heading = useRef(null);
  const token = params.get('token') || '';
  const { busy, error, invalidLink, resetPassword } = usePasswordReset(token);

  useEffect(() => {
    document.title = 'Reset your password | MainChatbot';
    heading.current?.focus();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (await resetPassword(values.get('password'), values.get('confirmPassword'))) {
      auth.clearSession();
      // Replace the token URL so Back does not reopen a successfully used reset link.
      navigate('/login', { replace: true, state: { passwordReset: true } });
    }
  }

  return <AuthLayout>
    <div className="mb-5">
      <div className="mb-3 grid size-11 [@media(max-height:760px)]:hidden place-items-center rounded-2xl border border-accent/20 bg-accent-soft text-accent" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
      </div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[.16em] text-accent">Account recovery</p>
      <h1 ref={heading} tabIndex={-1} className="text-[32px] font-semibold leading-tight tracking-[-.035em] text-heading focus-visible:outline-accent">{invalidLink ? 'Let’s get a fresh link.' : 'Set a new password.'}</h1>
      <p className="mt-3 text-sm leading-6 text-muted">{invalidLink ? 'Request another reset email to get back to your conversations.' : 'Choose a strong password, then sign in to pick up where you left off.'}</p>
    </div>
    {invalidLink ? <div className="space-y-6">
      <Notice error>{token ? 'This reset link is invalid, expired, or already used.' : 'This reset link is missing its token. Open the complete link from your email.'}</Notice>
      <Link href="/forgot-password" className="primary-button">Request a new reset link <span aria-hidden="true">→</span></Link>
    </div> : <form onSubmit={submit} aria-busy={busy}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <Field name="password" label="New password" type="password" autoComplete="new-password" placeholder="Make it a strong one" minLength={8} maxLength={72} hint={passwordHint} required />
        <Field name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" placeholder="Enter your new password again" minLength={8} maxLength={72} required />
        {error && <Notice error>{error}</Notice>}
        <button type="submit" className="primary-button" disabled={busy}>{busy ? 'Updating password…' : 'Update password'}<span aria-hidden="true">{busy ? '…' : '→'}</span></button>
      </fieldset>
      <p className="mt-4 text-center text-xs leading-6 text-muted">You’ll return to sign in once your password is updated.</p>
    </form>}
    <div className="mt-4 text-center"><Link href="/login" className="text-sm font-medium text-accent hover:underline">← Back to sign in</Link></div>
  </AuthLayout>;
}
