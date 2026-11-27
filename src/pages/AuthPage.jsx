import { useEffect, useRef, useState } from 'react';
import { AuthLayout, Field, Link, Notice } from '../components/AuthUI';
import { authApi } from '../lib/api';
import { useLocation, useNavigate } from 'react-router-dom';
const copy = {
  '/login': ['Welcome back.', 'Your next conversation is waiting.', 'Sign in', 'Signing in…'],
  '/register': ['A fresh start for your ideas.', 'Create your MainChatbot account.', 'Create account', 'Creating account…'],
  '/forgot-password': ['Forgot your password?', 'It happens. We’ll send you a link to reset it.', 'Send reset link', 'Sending link…'],
  '/verify-email': ['Verify your email.', 'One last step to confirm this is you.', 'Verify email', 'Verifying…']
};
const passwordHint = '8–72 characters, with uppercase, lowercase, a number, and a special character.';
export default function AuthPage({
  page,
  auth
}) {
  const mode = copy[page] ? page : '/login';
  const navigate = useNavigate();
  const location = useLocation();
  const [title, subtitle, action, pendingAction] = copy[mode];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const heading = useRef(null);
  const inFlight = useRef(false);
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const isNewPassword = mode === '/register';
  const requiresToken = mode === '/verify-email';
  useEffect(() => {
    document.title = `${title} | MainChatbot`;
    heading.current?.focus();
  }, [title]);
  async function submit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    if (isNewPassword && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/.test(values.password)) {
      setError(`Use ${passwordHint.toLowerCase()}`);
      return;
    }
    if (isNewPassword && values.password !== values.confirmPassword) {
      setError('Your passwords don’t match. Please check them.');
      return;
    }
    if (mode === '/register' && values.name.trim().length < 2) {
      setError('Please enter a name with at least two characters.');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      if (mode === '/login') {
        await auth.login(values.email.trim(), values.password);
        navigate('/chat');
      }
      if (mode === '/register') {
        await authApi.register({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          // Keep the legacy backend field empty for normal browser registration.
          website: ''
        });
        setSuccess('Registration request received. Check your email for next steps.');
      }
      if (mode === '/forgot-password') {
        const result = await authApi.forgot(values.email.trim());
        setSuccess(result.message);
      }
      if (mode === '/verify-email') {
        const result = await authApi.verify(token);
        setSuccess(result.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return <AuthLayout>{mode === '/login' && location.state?.passwordReset && <div className="mb-6"><Notice>Password updated successfully. Sign in with your new password.</Notice></div>}<div className="mb-5"><div className="mb-3 grid size-11 [@media(max-height:760px)]:hidden place-items-center rounded-2xl border border-accent/20 bg-accent-soft text-xl text-accent" aria-hidden="true">{success ? '✓' : mode === '/forgot-password' ? '↗' : '✳'}</div><h1 ref={heading} tabIndex={-1} className="text-[32px] font-semibold leading-tight tracking-[-.035em] text-heading focus-visible:outline-accent">{success ? mode === '/forgot-password' ? 'Check your inbox.' : 'You’re all set.' : title}</h1><p className="mt-2 text-sm leading-6 text-muted">{success ? 'One step closer to your next conversation.' : subtitle}</p></div>{success ? <div className="space-y-6"><Notice>{success}</Notice><Link href="/login" className="primary-button">Back to sign in <span aria-hidden="true">→</span></Link>{mode === '/forgot-password' && <p className="text-center text-xs leading-6 text-muted">Don’t see the email? Check your spam folder. Reset links expire after 15 minutes.</p>}</div> : <><form onSubmit={submit} className="space-y-4" aria-busy={busy}><fieldset disabled={busy} className="min-w-0 space-y-4">{mode === '/register' && <Field name="name" label="Your name" placeholder="Alex Morgan" autoComplete="name" minLength={2} maxLength={100} required />}{!requiresToken && <Field name="email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" required />}{(mode === '/login' || isNewPassword) && <Field name="password" label={isNewPassword ? 'Create a password' : 'Password'} type="password" placeholder={isNewPassword ? 'Make it a strong one' : 'Enter your password'} autoComplete={isNewPassword ? 'new-password' : 'current-password'} minLength={isNewPassword ? 8 : undefined} maxLength={isNewPassword ? 72 : undefined} hint={isNewPassword ? passwordHint : undefined} required />}{isNewPassword && <Field name="confirmPassword" label="Confirm password" type="password" placeholder="Enter your password again" autoComplete="new-password" required />}{mode === '/login' && <div className="text-right"><Link href="/forgot-password" className="text-sm font-medium text-accent hover:underline">Forgot password?</Link></div>}{requiresToken && !token && <Notice error>This link is missing its token. {mode === '/reset-password' ? <Link className="underline" href="/forgot-password">Request a new reset link.</Link> : 'Please open the complete link from your verification email.'}</Notice>}{error && <Notice error>{error}</Notice>}{auth.sessionError && !error && mode === '/login' && <Notice error>{auth.sessionError}</Notice>}<button className="primary-button" disabled={busy || requiresToken && !token} type="submit">{busy ? pendingAction : action}<span aria-hidden="true">{busy ? '…' : '→'}</span></button></fieldset></form><div className="mt-4 text-center text-sm text-muted">{mode === '/login' ? <>New here? <Link href="/register" className="font-semibold text-accent hover:underline">Create an account</Link></> : mode === '/register' ? <>Already have an account? <Link href="/login" className="font-semibold text-accent hover:underline">Sign in</Link></> : <Link href="/login" className="font-medium text-accent hover:underline">← Back to sign in</Link>}</div></>}</AuthLayout>;
}
