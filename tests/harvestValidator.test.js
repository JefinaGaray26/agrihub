// Tests for the harvest form rules, payload builders and RPC argument builders in src/lib/validators.js.
// These are AUTOMATED tests of our own code. They cannot prove the live Supabase calls work:
// that needs the manual browser tests in docs/M2-BATCH-B-TEST-PLAN.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HARVEST_GRADES,
  REASON_MIN_LENGTH,
  todayLocalDate,
  toCorrectionArgs,
  toHarvestDetailsPayload,
  toHarvestPayload,
  toVoidArgs,
  validateCorrection,
  validateHarvest,
  validateHarvestDetails,
  validateVoidReason,
} from '../src/lib/validators.js';
import { friendlyDbError } from '../src/lib/dbErrors.js';

const TODAY = '2026-12-11';

function validHarvest() {
  return {
    productId: 'product-1',
    harvestDate: '2026-12-10',
    quantity: '12.5',
    location: 'North field',
    qualityGrade: 'A',
    notes: '',
  };
}

// ----- Record harvest -----

test('a complete harvest form has no errors', () => {
  assert.deepEqual(validateHarvest(validHarvest(), TODAY), {});
});

test('the product is required', () => {
  assert.ok(validateHarvest({ ...validHarvest(), productId: '' }, TODAY).productId);
});

test('location is required and cannot be only spaces', () => {
  assert.ok(validateHarvest({ ...validHarvest(), location: '' }, TODAY).location);
  assert.ok(validateHarvest({ ...validHarvest(), location: '   ' }, TODAY).location);
  assert.ok(validateHarvest({ ...validHarvest(), location: 'x'.repeat(201) }, TODAY).location);
});

test('quality grade is required and only A, B or C are allowed', () => {
  assert.deepEqual(HARVEST_GRADES, ['A', 'B', 'C']);
  assert.ok(validateHarvest({ ...validHarvest(), qualityGrade: '' }, TODAY).qualityGrade);
  assert.ok(validateHarvest({ ...validHarvest(), qualityGrade: 'D' }, TODAY).qualityGrade);
  assert.ok(validateHarvest({ ...validHarvest(), qualityGrade: 'a' }, TODAY).qualityGrade);
  for (const grade of HARVEST_GRADES) {
    assert.equal(validateHarvest({ ...validHarvest(), qualityGrade: grade }, TODAY).qualityGrade, undefined);
  }
});

test('quantity must be positive with at most 2 decimals', () => {
  for (const bad of ['', '0', '0.00', '-1', 'abc', '1e3', '12.345', '1,000', ' ']) {
    assert.ok(validateHarvest({ ...validHarvest(), quantity: bad }, TODAY).quantity, `"${bad}" should be rejected`);
  }
  for (const good of ['1', '0.01', '12.5', '12.50', '9999999999.99']) {
    assert.equal(validateHarvest({ ...validHarvest(), quantity: good }, TODAY).quantity, undefined, `"${good}" should pass`);
  }
});

test('a future harvest date is rejected, today and the past are accepted', () => {
  assert.ok(validateHarvest({ ...validHarvest(), harvestDate: '2026-12-12' }, TODAY).harvestDate);
  assert.ok(validateHarvest({ ...validHarvest(), harvestDate: '2027-01-01' }, TODAY).harvestDate);
  assert.equal(validateHarvest({ ...validHarvest(), harvestDate: TODAY }, TODAY).harvestDate, undefined);
  assert.equal(validateHarvest({ ...validHarvest(), harvestDate: '2020-01-31' }, TODAY).harvestDate, undefined);
});

test('a missing or impossible date is rejected', () => {
  assert.ok(validateHarvest({ ...validHarvest(), harvestDate: '' }, TODAY).harvestDate);
  assert.ok(validateHarvest({ ...validHarvest(), harvestDate: '2026-02-30' }, TODAY).harvestDate);
  assert.ok(validateHarvest({ ...validHarvest(), harvestDate: '11/12/2026' }, TODAY).harvestDate);
});

test('todayLocalDate formats a date as YYYY-MM-DD', () => {
  assert.equal(todayLocalDate(new Date(2026, 11, 5)), '2026-12-05');
  assert.equal(todayLocalDate(new Date(2027, 0, 1)), '2027-01-01');
});

test('notes are optional but limited in length', () => {
  assert.equal(validateHarvest({ ...validHarvest(), notes: '' }, TODAY).notes, undefined);
  assert.ok(validateHarvest({ ...validHarvest(), notes: 'x'.repeat(501) }, TODAY).notes);
});

// ----- Edit details -----

test('edit details needs date, location and grade but not product or quantity', () => {
  const values = { harvestDate: '2026-12-10', location: 'Plot 2', qualityGrade: 'B', notes: '' };
  assert.deepEqual(validateHarvestDetails(values, TODAY), {});
  const errors = validateHarvestDetails({ harvestDate: '2027-01-01', location: '', qualityGrade: '', notes: '' }, TODAY);
  assert.ok(errors.harvestDate && errors.location && errors.qualityGrade);
});

// ----- Correction and void -----

test('a correction needs a new, different, valid quantity and a reason', () => {
  assert.deepEqual(validateCorrection({ newQuantity: '8', reason: 'Counted again' }, 10), {});
  assert.ok(validateCorrection({ newQuantity: '10', reason: 'Counted again' }, 10).newQuantity);
  assert.ok(validateCorrection({ newQuantity: '10.00', reason: 'Counted again' }, '10.00').newQuantity);
  assert.ok(validateCorrection({ newQuantity: '0', reason: 'Counted again' }, 10).newQuantity);
  assert.ok(validateCorrection({ newQuantity: '8.123', reason: 'Counted again' }, 10).newQuantity);
  assert.ok(validateCorrection({ newQuantity: '', reason: 'Counted again' }, 10).newQuantity);
});

test('correction and void reasons need at least 5 characters after trimming', () => {
  assert.equal(REASON_MIN_LENGTH, 5);
  assert.ok(validateCorrection({ newQuantity: '8', reason: '    ' }, 10).reason);
  assert.ok(validateCorrection({ newQuantity: '8', reason: 'abcd' }, 10).reason);
  assert.equal(validateCorrection({ newQuantity: '8', reason: 'abcde' }, 10).reason, undefined);
  assert.ok(validateVoidReason({ reason: '' }).reason);
  assert.ok(validateVoidReason({ reason: ' ab ' }).reason);
  assert.deepEqual(validateVoidReason({ reason: 'Entered by mistake' }), {});
});

// ----- Payload builders: only allowed fields are ever sent -----

test('the record payload has exactly the allowed columns and no status or stock fields', () => {
  const payload = toHarvestPayload({ ...validHarvest(), location: '  North field ', notes: '  ' });
  assert.deepEqual(payload, {
    product_id: 'product-1',
    harvest_date: '2026-12-10',
    quantity: 12.5,
    location: 'North field',
    quality_grade: 'A',
    notes: null,
  });
  for (const forbidden of ['status', 'voided_at', 'voided_by', 'void_reason', 'id', 'quantity_available']) {
    assert.equal(forbidden in payload, false, `${forbidden} must not be sent`);
  }
});

test('the edit payload contains only the four columns the database allows', () => {
  const payload = toHarvestDetailsPayload({
    ...validHarvest(),
    quantity: '999',
    productId: 'other-product',
    notes: ' dry weather ',
  });
  assert.deepEqual(Object.keys(payload).sort(), ['harvest_date', 'location', 'notes', 'quality_grade']);
  assert.equal(payload.notes, 'dry weather');
});

test('RPC arguments use the exact names verified on the live database', () => {
  assert.deepEqual(toCorrectionArgs('h-1', ' 8.5 ', '  Counted again '), {
    p_harvest_id: 'h-1',
    p_new_quantity: 8.5,
    p_reason: 'Counted again',
  });
  assert.deepEqual(toVoidArgs('h-1', '  Entered twice '), { p_harvest_id: 'h-1', p_reason: 'Entered twice' });
});

// ----- Database errors are shown as written -----

test('errors raised by the harvest functions are displayed unchanged', () => {
  const messages = [
    'Cannot void: part of this harvest is already sold. Current stock is 2, and voiding would remove 10.',
    'Harvest not found, or it is not yours.',
    'The new quantity is the same as the current quantity.',
  ];
  for (const message of messages) {
    assert.equal(friendlyDbError({ code: 'P0001', message }), message);
  }
});
