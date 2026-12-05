// authMessages.js: small helpers for signing in (no screens, easy to test).
//
// - authErrorMessage(): turns Supabase Auth errors into short, friendly sentences.
// - linkErrorMessage(): explains problems with the link in a confirmation email.
// - safeNextPath(): only allows going back to a page INSIDE EventWise after sign-in
//   (so a crafted link can't send people to another website).
// - checkSignUpForm() / checkSignInForm(): form checks before anything is sent.

export const MIN_PASSWORD_LENGTH = 8; // matches the Supabase Authentication setting

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function authErrorMessage(error) {
  const code = error?.code || '';
  const message = error?.message || '';
  const status = error?.status;

  if (error?.name === 'AuthRetryableFetchError' || status === 0 || /fetch|network/i.test(message)) {
    return 'Could not reach the server. Please check your internet connection.';
  }
  switch (code) {
    case 'invalid_credentials':
      return 'Incorrect email or password.';
    case 'email_not_confirmed':
      return 'Please confirm your email first. Use the link we sent you, or send a new one below.';
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Try signing in instead.';
    case 'weak_password':
      return `Please choose a stronger password (at least ${MIN_PASSWORD_LENGTH} characters).`;
    case 'over_email_send_rate_limit':
      return 'Too many emails have been sent. Please wait a few minutes and try again.';
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'signup_disabled':
      return 'Creating new accounts is turned off right now.';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Please enter a valid email address.';
    case 'session_expired':
    case 'refresh_token_not_found':
    case 'refresh_token_already_used':
      return 'Your session has ended. Please sign in again.';
    default:
      break;
  }
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/email not confirmed/i.test(message)) {
    return 'Please confirm your email first. Use the link we sent you, or send a new one below.';
  }
  if (/password should be at least/i.test(message)) {
    return `Your password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return 'Something went wrong. Please try again.';
}

// Problems reported in the address after clicking an email link,
// e.g. /login#error=access_denied&error_code=otp_expired&error_description=...
export function linkErrorMessage(params) {
  const code = params.get('error_code') || '';
  const error = params.get('error') || '';
  if (!code && !error) return '';
  if (code === 'otp_expired') {
    return 'This confirmation link has expired or was already used. If you already confirmed your email, just sign in. Otherwise, send a new link from the Create account tab.';
  }
  return 'That link could not be used. Please sign in, or request a new confirmation email.';
}

// Only paths inside this site are allowed (e.g. "/events/123?tab=budget").
export function safeNextPath(next) {
  if (typeof next !== 'string') return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next === '/login' || next.startsWith('/login?') || next.startsWith('/login/')) return '/';
  return next;
}

export function checkSignInForm({ email, password }) {
  const errors = {};
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (!password) errors.password = 'Please enter your password.';
  return errors;
}

export function checkSignUpForm({ email, password, confirm }) {
  const errors = {};
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Your password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!errors.password && confirm !== password) errors.confirm = 'The passwords do not match.';
  return errors;
}
