// Turns raw Supabase Auth errors into short, friendly messages.
export function friendlyAuthError(error) {
  const text = (error && error.message ? error.message : '').toLowerCase();

  if (text.includes('invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (text.includes('already registered') || text.includes('already been registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (text.includes('database error saving new user')) {
    return 'We could not create your account. Please check your details (farmers must give a farm name and farm location) and try again.';
  }
  if (text.includes('rate limit') || text.includes('too many')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (text.includes('password') && text.includes('characters')) {
    return 'That password is too short.';
  }
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Could not reach the server. Check your internet connection and try again.';
  }
  return error && error.message ? error.message : 'Something went wrong. Please try again.';
}
