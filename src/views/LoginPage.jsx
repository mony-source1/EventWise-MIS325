// LoginPage (/login): Sign in or Create an account (Supabase mode only).
//
//   Sign in         -> email + password
//   Create account  -> email + password + confirm password, then "Check your email"
//   Check your email-> explains the confirmation link, with "Send it again"
//
// It also explains problems with confirmation links (expired / already used), and
// shows why someone landed here ("You've signed out", "Your session has ended").
// Passwords are only sent to Supabase; nothing is saved or logged by EventWise.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider.jsx';
import Loading from '@/components/Loading.jsx';
import MessageCard from '@/components/MessageCard.jsx';
import Logo from '@/components/Logo.jsx';
import HeroPhoto from '@/components/HeroPhoto.jsx';
import Icon from '@/components/Icon.jsx';
import { getSupabase } from '@/lib/supabaseClient.js';
import {
  MIN_PASSWORD_LENGTH,
  authErrorMessage,
  linkErrorMessage,
  safeNextPath,
  checkSignInForm,
  checkSignUpForm,
} from '@/lib/authMessages.js';

const RESEND_WAIT_SECONDS = 60;

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'));
  const reason = searchParams.get('reason');

  // 'signin' | 'signup' | 'check-email'
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { tone: 'danger' | 'success' | 'info', text }
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [canResend, setCanResend] = useState(false); // offer "send the link again"
  const [resendWait, setResendWait] = useState(0);
  const firstField = useRef(null);

  // ---------- Messages from the address: why we're here / email-link problems ----------
  useEffect(() => {
    if (auth.mode !== 'supabase') return;
    // Email links report problems after "#" (or sometimes after "?")
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const linkProblem = linkErrorMessage(hash) || linkErrorMessage(new URLSearchParams(window.location.search));
    if (linkProblem) {
      setMessage({ tone: 'danger', text: linkProblem });
      // Remove the error details from the address bar (keep ?next=)
      window.history.replaceState(null, '', window.location.pathname + (nextPath !== '/' ? `?next=${encodeURIComponent(nextPath)}` : ''));
    } else if (reason === 'expired') {
      setMessage({ tone: 'info', text: 'Your session has ended. Please sign in again.' });
    } else if (reason === 'signed-out') {
      setMessage({ tone: 'success', text: "You've signed out. See you next time!" });
    }
  }, [auth.mode, reason, nextPath]);

  // ---------- Already signed in (or just confirmed by email)? Go to the app ----------
  useEffect(() => {
    if (auth.mode === 'supabase' && auth.status === 'signedIn') router.replace(nextPath);
  }, [auth.mode, auth.status, nextPath, router]);

  // ---------- Countdown before "Send it again" can be used again ----------
  useEffect(() => {
    if (resendWait <= 0) return undefined;
    const timer = setTimeout(() => setResendWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendWait]);

  if (auth.mode === 'mock') {
    return (
      <MessageCard icon={<Icon name="unlock" />} title="No sign-in needed">
        EventWise is using the demo data saved in this browser, so there is nothing to sign in to.
        Sign-in is used when EventWise is connected to Supabase.
      </MessageCard>
    );
  }
  if (auth.status === 'misconfigured') {
    return (
      <MessageCard icon={<Icon name="settings" />} title="Supabase is not set up yet">
        Add the Supabase settings to .env.local and restart the app.
      </MessageCard>
    );
  }
  if (auth.status === 'loading') return <Loading label="Checking your sign-in…" />;
  if (auth.status === 'signedIn') return <Loading label="Signing you in…" />;

  // ---------- Form helpers ----------
  function switchMode(next) {
    setMode(next);
    setErrors({});
    setMessage(null);
    setCanResend(false);
    setForm((f) => ({ ...f, password: '', confirm: '' }));
    setTimeout(() => firstField.current?.focus(), 0);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleSignIn(e) {
    e.preventDefault();
    if (busy) return;
    const found = checkSignInForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setMessage(null);
    setCanResend(false);
    try {
      const { error } = await getSupabase().auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      });
      if (error) {
        setMessage({ tone: 'danger', text: authErrorMessage(error) });
        setCanResend(error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message || ''));
        setForm((f) => ({ ...f, password: '' }));
      }
      // On success, AuthProvider notices the sign-in and the effect above opens the app.
    } catch (error) {
      setMessage({ tone: 'danger', text: authErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(e) {
    e.preventDefault();
    if (busy) return;
    const found = checkSignUpForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setMessage(null);
    try {
      const { data, error } = await getSupabase().auth.signUp({
        email: form.email.trim(),
        password: form.password,
        // The confirmation email's link brings people back to this page
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) {
        setMessage({ tone: 'danger', text: authErrorMessage(error) });
      } else if (data.session) {
        // Email confirmation is turned off in Supabase: already signed in.
      } else {
        setForm((f) => ({ ...f, password: '', confirm: '' }));
        setMode('check-email');
        setResendWait(RESEND_WAIT_SECONDS);
      }
    } catch (error) {
      setMessage({ tone: 'danger', text: authErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (busy || resendWait > 0) return;
    const emailProblem = checkSignInForm({ email: form.email, password: 'x' }).email;
    if (emailProblem) {
      setErrors({ email: emailProblem });
      return;
    }
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.resend({
        type: 'signup',
        email: form.email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      setMessage(
        error
          ? { tone: 'danger', text: authErrorMessage(error) }
          : { tone: 'success', text: 'A new confirmation link is on its way. Check your inbox (and spam folder).' }
      );
      if (!error) setResendWait(RESEND_WAIT_SECONDS);
    } catch (error) {
      setMessage({ tone: 'danger', text: authErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  const field = (name, label, type, autoComplete, hint) => (
    <div className={`field ${errors[name] ? 'field-error' : ''}`}>
      <label htmlFor={`auth-${name}`}>{label}</label>
      <input
        ref={name === 'email' ? firstField : undefined}
        id={`auth-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={form[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `auth-${name}-error` : hint ? `auth-${name}-hint` : undefined}
        disabled={busy}
      />
      {errors[name] ? (
        <p className="field-message" id={`auth-${name}-error`}>{errors[name]}</p>
      ) : (
        hint && <p className="field-hint" id={`auth-${name}-hint`}>{hint}</p>
      )}
    </div>
  );

  const passwordType = showPassword ? 'text' : 'password';

  return (
    <div className="auth-layout">
      {/* Wide screens only: the five event-type photos beside the form (hidden on phones) */}
      <aside className="auth-aside" aria-label="About EventWise">
        <p className="eyebrow">
          <span className="eyebrow-line" aria-hidden="true" />
          Event planning assistant
        </p>
        <p className="auth-aside-title">
          Every occasion, <em>beautifully</em> organized.
        </p>
        <HeroPhoto compact />
      </aside>

      <div className="auth-page">
        <div className="card auth-card">
          <div className="auth-header">
            <Logo size={44} />
            <p className="auth-eyebrow">{mode === 'check-email' ? 'Almost there' : mode === 'signup' ? 'New here' : 'Welcome back'}</p>
            <h1>{mode === 'check-email' ? 'Check your email' : <>Welcome to <em>EventWise</em></>}</h1>
            <p className="muted">
              {mode === 'check-email'
                ? 'One more step to create your account.'
                : 'Plan your events: budget, guests, tasks and risks in one place.'}
            </p>
            <span className="ornament-divider" aria-hidden="true"><Icon name="sparkles" /></span>
          </div>

          {mode !== 'check-email' && (
            <div className="auth-switch" role="tablist" aria-label="Sign in or create an account">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`auth-switch-btn ${mode === 'signin' ? 'auth-switch-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-switch-btn ${mode === 'signup' ? 'auth-switch-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>
          )}

          {message && (
            <p className={`alert alert-${message.tone} auth-message`} role={message.tone === 'danger' ? 'alert' : 'status'}>
              {message.text}
            </p>
          )}

          {mode === 'check-email' ? (
            <div className="auth-check-email">
              <span className="empty-icon" aria-hidden="true"><Icon name="inbox" /></span>
              <p>
                We sent a confirmation link to <strong>{form.email.trim()}</strong>. Open the email and
                click the link to finish creating your account. It works best in this same browser.
              </p>
              <p className="muted">Can&apos;t find it? Check your spam folder, or send it again.</p>
              <div className="auth-actions">
                <button type="button" className="btn btn-secondary" onClick={handleResend} disabled={busy || resendWait > 0}>
                  {resendWait > 0 ? `Send it again (${resendWait}s)` : 'Send it again'}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => switchMode('signin')}>
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={mode === 'signin' ? handleSignIn : handleSignUp} noValidate className="auth-form">
              {field('email', 'Email', 'email', 'email')}
              {field(
                'password',
                'Password',
                passwordType,
                mode === 'signin' ? 'current-password' : 'new-password',
                mode === 'signup' ? `At least ${MIN_PASSWORD_LENGTH} characters.` : undefined
              )}
              {mode === 'signup' && field('confirm', 'Confirm password', passwordType, 'new-password')}

              <label className="auth-show-password">
                <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
                Show password
              </label>

              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
              </button>

              {canResend && (
                <button type="button" className="link-button auth-resend" onClick={handleResend} disabled={busy || resendWait > 0}>
                  {resendWait > 0 ? `Send a new confirmation link (${resendWait}s)` : 'Send a new confirmation link'}
                </button>
              )}
            </form>
          )}
        </div>
        <p className="auth-footnote muted">
          <Icon name="lock" /> Your events are private: only you can see them after signing in.
        </p>
      </div>
    </div>
  );
}
