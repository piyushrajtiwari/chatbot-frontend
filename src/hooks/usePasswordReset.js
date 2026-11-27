import { useRef, useState } from 'react';
import { authApi } from '../lib/api';

export const passwordHint = '8–72 characters, with uppercase, lowercase, a number, and a special character.';

export function usePasswordReset(token) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [invalidLink, setInvalidLink] = useState(!token);
  const inFlight = useRef(false);

  async function resetPassword(password, confirmation) {
    // Lock immediately: React state alone cannot prevent rapid duplicate submissions.
    if (inFlight.current || invalidLink) return false;
    setError('');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/.test(password)) {
      setError(`Use ${passwordHint.toLowerCase()}`);
      return false;
    }
    if (password !== confirmation) {
      setError('Your passwords don’t match. Please check them.');
      return false;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      // The backend validates the single-use token and clears authentication cookies.
      await authApi.reset(token, password);
      return true;
    } catch (err) {
      if (err.status === 400 && /invalid or expired reset link/i.test(err.message)) {
        setInvalidLink(true);
      } else {
        setError(err.message);
      }
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return { busy, error, invalidLink, resetPassword };
}
