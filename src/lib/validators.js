// Form validation. Each function returns an object like { email: 'message' }.
// An empty object means the form is valid.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;

export const PASSWORD_MIN_LENGTH = 8;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Enter your password.';
  }
  return errors;
}

export function validateRegistration(values) {
  const errors = {};
  if (values.role !== 'customer' && values.role !== 'farmer') {
    errors.role = 'Choose Customer or Farmer.';
  }
  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }
  if (!values.email.trim()) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (values.phone.trim() && !PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'Use 7 to 20 digits, spaces, + ( ) or - only.';
  }
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'The two passwords do not match.';
  }
  if (values.role === 'farmer') {
    if (!values.farmName.trim()) {
      errors.farmName = 'Farmers must enter a farm name.';
    }
    if (!values.farmLocation.trim()) {
      errors.farmLocation = 'Farmers must enter the farm location.';
    }
  }
  return errors;
}

export function validateProfile(values, role) {
  const errors = {};
  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }
  if (values.phone.trim() && !PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'Use 7 to 20 digits, spaces, + ( ) or - only.';
  }
  if (role === 'farmer') {
    if (!values.farmName.trim()) {
      errors.farmName = 'A farmer account needs a farm name.';
    }
    if (!values.farmLocation.trim()) {
      errors.farmLocation = 'A farmer account needs a farm location.';
    }
  }
  return errors;
}
