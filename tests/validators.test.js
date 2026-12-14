// Automated tests for the form validators (src/lib/validators.js).
// They use Node's built-in test runner, so no extra packages are needed.
// Run them with:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateLogin,
  validateRegistration,
  validateProfile,
  PASSWORD_MIN_LENGTH,
} from '../src/lib/validators.js';

// A registration form that is valid, used as a starting point in the tests below.
function validCustomer() {
  return {
    role: 'customer',
    fullName: 'Test Customer',
    email: 'customer@example.com',
    phone: '',
    password: 'longenough1',
    confirmPassword: 'longenough1',
    farmName: '',
    farmLocation: '',
  };
}

test('login: a valid email and password produce no errors', () => {
  assert.deepEqual(validateLogin({ email: 'a@b.co', password: 'secret' }), {});
});

test('login: empty fields are rejected', () => {
  const errors = validateLogin({ email: '', password: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);
});

test('login: a badly formed email is rejected', () => {
  assert.ok(validateLogin({ email: 'not-an-email', password: 'x' }).email);
});

test('registration: a valid customer form has no errors', () => {
  assert.deepEqual(validateRegistration(validCustomer()), {});
});

test('registration: the Administrator role can never be chosen', () => {
  const values = { ...validCustomer(), role: 'admin' };
  assert.ok(validateRegistration(values).role);
});

test('registration: a short password is rejected', () => {
  const values = { ...validCustomer(), password: 'short', confirmPassword: 'short' };
  assert.ok(values.password.length < PASSWORD_MIN_LENGTH);
  assert.ok(validateRegistration(values).password);
});

test('registration: mismatched passwords are rejected', () => {
  const values = { ...validCustomer(), confirmPassword: 'different123' };
  assert.ok(validateRegistration(values).confirmPassword);
});

test('registration: a farmer must give a farm name and a farm location', () => {
  const values = { ...validCustomer(), role: 'farmer' };
  const errors = validateRegistration(values);
  assert.ok(errors.farmName);
  assert.ok(errors.farmLocation);
});

test('registration: a farmer with farm details is accepted', () => {
  const values = { ...validCustomer(), role: 'farmer', farmName: 'Green Acres', farmLocation: 'Davao' };
  assert.deepEqual(validateRegistration(values), {});
});

test('registration: an invalid phone number is rejected', () => {
  const values = { ...validCustomer(), phone: 'abc' };
  assert.ok(validateRegistration(values).phone);
});

test('profile: a farmer cannot save without farm details', () => {
  const errors = validateProfile({ fullName: 'Farmer One', phone: '', farmName: '', farmLocation: '' }, 'farmer');
  assert.ok(errors.farmName);
  assert.ok(errors.farmLocation);
});

test('profile: a customer does not need farm details', () => {
  const errors = validateProfile({ fullName: 'Customer One', phone: '', farmName: '', farmLocation: '' }, 'customer');
  assert.deepEqual(errors, {});
});
