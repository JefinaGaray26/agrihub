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

// ----- Product form (Farmer module) -----

// Must match the CHECK rule on products.unit in the database.
export const PRODUCT_UNITS = ['kg', 'g', 'piece', 'bundle', 'sack', 'dozen', 'liter'];

// Up to 10 digits before the point and 2 after it, like numeric(12,2).
const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export function validateProduct(values) {
  const errors = {};
  const name = values.name.trim();
  if (name.length < 2) {
    errors.name = 'Enter a product name (at least 2 characters).';
  } else if (name.length > 100) {
    errors.name = 'Use 100 characters or fewer.';
  }
  if (!values.categoryId) {
    errors.categoryId = 'Choose a category.';
  }
  if (!PRODUCT_UNITS.includes(values.unit)) {
    errors.unit = 'Choose a unit.';
  }
  const price = values.price.trim();
  if (!price) {
    errors.price = 'Enter the price per unit.';
  } else if (!MONEY_PATTERN.test(price)) {
    errors.price = 'Use a number with at most 2 decimal places, for example 45.50.';
  } else if (Number(price) <= 0) {
    errors.price = 'The price must be greater than zero.';
  }
  if (values.description.trim().length > 500) {
    errors.description = 'Use 500 characters or fewer.';
  }
  return errors;
}

// Turns the form values into the columns sent to the database.
// farmer_id is NOT here: it is added by createProduct() and can never be edited.
export function toProductPayload(values) {
  return {
    name: values.name.trim(),
    category_id: values.categoryId,
    unit: values.unit,
    price_per_unit: Number(values.price.trim()),
    description: values.description.trim() || null,
    is_listed: Boolean(values.isListed),
  };
}
