// Tests for the friendly database error messages in src/lib/dbErrors.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { friendlyDbError } from '../src/lib/dbErrors.js';

test('a duplicate product name gets a clear message', () => {
  const message = friendlyDbError({ code: '23505', message: 'duplicate key value' }, 'save-product');
  assert.match(message, /already have a product with this name/);
});

test('deleting a product that has history says to unlist it', () => {
  const message = friendlyDbError({ code: '23503', message: 'foreign key violation' }, 'delete-product');
  assert.match(message, /Unlist it instead/);
});

test('a row level security error becomes a permission message', () => {
  const message = friendlyDbError({ code: '42501', message: 'new row violates row-level security policy' });
  assert.match(message, /do not have permission/);
});

test('a message raised by a database function is shown as written', () => {
  const message = friendlyDbError({ code: 'P0001', message: 'Stock cannot go below zero.' });
  assert.equal(message, 'Stock cannot go below zero.');
});

test('a network failure is explained', () => {
  assert.match(friendlyDbError({ message: 'Failed to fetch' }), /internet connection/);
});

test('an unknown error still returns readable text', () => {
  assert.equal(friendlyDbError({ message: 'Something odd' }), 'Something odd');
  assert.match(friendlyDbError(null), /Something went wrong/);
});
