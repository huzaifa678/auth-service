// Pragmatic email check: a single @, no spaces, a dotted domain. Not RFC-5322-exhaustive
// deliverability is proven by the verification flow, not by a regex.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMAIL_MAX = 254; // RFC 5321 max length of a forward-path address.
const PASSWORD_MIN = 8;
// bcrypt only hashes the first 72 bytes, cap here rather than let two different long
// passwords collide to the same hash.
const PASSWORD_MAX = 72;

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.extensions = { code: 'BAD_USER_INPUT' };
  }
}

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

export function validateRegister({ email, password }) {
  if (!isNonEmptyString(email)) throw new ValidationError('email is required');
  const trimmed = email.trim();
  if (trimmed.length > EMAIL_MAX) throw new ValidationError('email is too long');
  if (!EMAIL_RE.test(trimmed)) throw new ValidationError('email format is invalid');

  if (typeof password !== 'string' || password.length === 0) {
    throw new ValidationError('password is required');
  }
  if (password.length < PASSWORD_MIN) {
    throw new ValidationError(`password must be at least ${PASSWORD_MIN} characters`);
  }
  if (password.length > PASSWORD_MAX) {
    throw new ValidationError(`password must be at most ${PASSWORD_MAX} characters`);
  }

  return { email: trimmed, password };
}

export function validateCredentials({ email, password }) {
  if (!isNonEmptyString(email)) throw new ValidationError('email is required');
  if (typeof password !== 'string' || password.length === 0) {
    throw new ValidationError('password is required');
  }
  if (email.length > EMAIL_MAX || password.length > PASSWORD_MAX) {
    throw new ValidationError('invalid credentials');
  }
  return { email: email.trim(), password };
}

export function validateToken(token) {
  if (!isNonEmptyString(token)) throw new ValidationError('token is required');
  return token;
}
