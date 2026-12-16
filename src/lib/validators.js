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

// ----- Harvest forms (Farmer module, Batch B) -----

// Must match the CHECK rule on harvest_records.quality_grade in the database.
export const HARVEST_GRADES = ['A', 'B', 'C'];

// The reason typed for a correction or a void must have at least this many characters
// (the database function checks the same rule after trimming spaces).
export const REASON_MIN_LENGTH = 5;

// Up to 10 digits before the point and 2 after it, like numeric(12,2).
const QUANTITY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

// Today's date in the user's own time zone, as "YYYY-MM-DD".
export function todayLocalDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// True for a real calendar date written as YYYY-MM-DD (so 2026-02-30 is rejected).
function isRealDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// Shared checks for the three fields that can be edited after a harvest exists.
function checkHarvestDetails(values, today, errors) {
  const date = values.harvestDate.trim();
  if (!date) {
    errors.harvestDate = 'Enter the harvest date.';
  } else if (!isRealDate(date)) {
    errors.harvestDate = 'Enter a valid date.';
  } else if (date > today) {
    // ISO dates (YYYY-MM-DD) sort correctly as plain text.
    errors.harvestDate = 'The harvest date cannot be in the future.';
  }
  const location = values.location.trim();
  if (!location) {
    errors.location = 'Enter the harvest location.';
  } else if (location.length > 200) {
    errors.location = 'Use 200 characters or fewer.';
  }
  if (!HARVEST_GRADES.includes(values.qualityGrade)) {
    errors.qualityGrade = 'Choose a quality grade (A, B or C).';
  }
  if (values.notes.trim().length > 500) {
    errors.notes = 'Use 500 characters or fewer.';
  }
}

// A quantity typed as text: positive, at most 2 decimals. Returns an error message or ''.
function checkQuantityText(text) {
  const value = text.trim();
  if (!value) {
    return 'Enter the quantity.';
  }
  if (!QUANTITY_PATTERN.test(value)) {
    return 'Use a number with at most 2 decimal places, for example 12.5.';
  }
  if (Number(value) <= 0) {
    return 'The quantity must be greater than zero.';
  }
  return '';
}

// "Record harvest" form. Product, date, quantity, location and grade are all required.
export function validateHarvest(values, today = todayLocalDate()) {
  const errors = {};
  if (!values.productId) {
    errors.productId = 'Choose one of your products.';
  }
  const quantityError = checkQuantityText(values.quantity);
  if (quantityError) {
    errors.quantity = quantityError;
  }
  checkHarvestDetails(values, today, errors);
  return errors;
}

// "Edit details" form: only date, location, grade and notes (the columns the database allows).
export function validateHarvestDetails(values, today = todayLocalDate()) {
  const errors = {};
  checkHarvestDetails(values, today, errors);
  return errors;
}

function checkReason(text) {
  return text.trim().length < REASON_MIN_LENGTH
    ? `Please type a reason of at least ${REASON_MIN_LENGTH} characters.`
    : '';
}

// "Correct quantity" dialog. currentQuantity is the harvest's present quantity.
export function validateCorrection(values, currentQuantity) {
  const errors = {};
  const quantityError = checkQuantityText(values.newQuantity);
  if (quantityError) {
    errors.newQuantity = quantityError;
  } else if (Number(values.newQuantity.trim()) === Number(currentQuantity)) {
    errors.newQuantity = 'The new quantity is the same as the current quantity.';
  }
  const reasonError = checkReason(values.reason);
  if (reasonError) {
    errors.reason = reasonError;
  }
  return errors;
}

// "Void harvest" dialog.
export function validateVoidReason(values) {
  const errors = {};
  const reasonError = checkReason(values.reason);
  if (reasonError) {
    errors.reason = reasonError;
  }
  return errors;
}

// The columns sent when a harvest is recorded. status and every void column are NOT here:
// the database sets them. Stock is NOT here either: a database trigger adds it to inventory.
export function toHarvestPayload(values) {
  return {
    product_id: values.productId,
    harvest_date: values.harvestDate.trim(),
    quantity: Number(values.quantity.trim()),
    location: values.location.trim(),
    quality_grade: values.qualityGrade,
    notes: values.notes.trim() || null,
  };
}

// The ONLY columns an ordinary edit may send (these are the four the database allows).
// quantity, product_id, status and void columns are never included.
export function toHarvestDetailsPayload(values) {
  return {
    harvest_date: values.harvestDate.trim(),
    location: values.location.trim(),
    quality_grade: values.qualityGrade,
    notes: values.notes.trim() || null,
  };
}

// Argument names exactly as verified on the live database:
//   correct_harvest_quantity(p_harvest_id uuid, p_new_quantity numeric, p_reason text)
export function toCorrectionArgs(harvestId, newQuantity, reason) {
  return {
    p_harvest_id: harvestId,
    p_new_quantity: Number(String(newQuantity).trim()),
    p_reason: reason.trim(),
  };
}

//   void_harvest(p_harvest_id uuid, p_reason text)
export function toVoidArgs(harvestId, reason) {
  return { p_harvest_id: harvestId, p_reason: reason.trim() };
}

// ----- Inventory threshold and manual stock adjustment (Batch C) -----

// The low-stock threshold: zero or more, at most 2 decimal places (like numeric(12,2)).
export function validateThreshold(text) {
  const value = String(text).trim();
  if (!value) {
    return { threshold: 'Enter a threshold (0 or more).' };
  }
  if (!QUANTITY_PATTERN.test(value)) {
    return { threshold: 'Use a number of 0 or more with at most 2 decimal places, for example 10 or 7.5.' };
  }
  return {};
}

// The ONLY column an inventory update may send. quantity_available is never included:
// stock changes only through harvests, orders and the manual adjustment function.
export function toThresholdPayload(text) {
  return { low_stock_threshold: Number(String(text).trim()) };
}

export const ADJUST_DIRECTIONS = ['add', 'subtract'];

// Number of characters that are not spaces, tabs or new lines.
function countVisibleCharacters(text) {
  return String(text).replace(/\s/g, '').length;
}

// "Add 5" -> +5 and "Subtract 5" -> -5. Returns null if the input is not valid.
export function toSignedChange(direction, quantityText) {
  const text = String(quantityText).trim();
  if (!ADJUST_DIRECTIONS.includes(direction) || !QUANTITY_PATTERN.test(text) || Number(text) <= 0) {
    return null;
  }
  const amount = Number(text);
  return direction === 'subtract' ? -amount : amount;
}

// Manual adjustment form. The note needs at least 5 characters that are not spaces
// (a little stricter than the database, which trims spaces and counts 5).
export function validateAdjustment(values) {
  const errors = {};
  if (!values.productId) {
    errors.productId = 'Choose one of your products.';
  }
  if (!ADJUST_DIRECTIONS.includes(values.direction)) {
    errors.direction = 'Choose whether to add or subtract stock.';
  }
  const quantityError = checkQuantityText(values.quantity);
  if (quantityError) {
    errors.quantity = quantityError;
  }
  if (countVisibleCharacters(values.note) < REASON_MIN_LENGTH) {
    errors.note = `Please type a reason with at least ${REASON_MIN_LENGTH} characters that are not spaces.`;
  } else if (values.note.trim().length > 500) {
    errors.note = 'Use 500 characters or fewer.';
  }
  return errors;
}

// Argument names exactly as verified on the live database:
//   manual_stock_adjustment(p_product_id uuid, p_change numeric, p_note text)
export function toAdjustmentArgs(values) {
  return {
    p_product_id: values.productId,
    p_change: toSignedChange(values.direction, values.quantity),
    p_note: values.note.trim(),
  };
}
