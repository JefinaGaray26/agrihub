import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCheckoutPayload, validateCoordinatePair } from '../src/lib/orderRules.js';

test('checkout payload contains only product IDs and quantities, never browser prices or farmer IDs', () => {
  const payload = buildCheckoutPayload({
    items: [{ productId: 'product-1', quantity: 2, price: 999, farmerId: 'fake-farmer' }],
    addressId: 'address-1', notes: '  Gate is blue  ', requestId: 'request-1',
  });
  assert.deepEqual(payload, {
    p_items: [{ product_id: 'product-1', quantity: 2 }],
    p_address_id: 'address-1',
    p_notes: 'Gate is blue',
    p_checkout_request_id: 'request-1',
  });
});

test('checkout payload rejects missing address, empty cart, and invalid quantities', () => {
  assert.throws(() => buildCheckoutPayload({ items: [], addressId: 'a', requestId: 'r' }), /at least one item/);
  assert.throws(() => buildCheckoutPayload({ items: [{ productId: 'p', quantity: 1 }], requestId: 'r' }), /address/);
  assert.throws(() => buildCheckoutPayload({ items: [{ productId: 'p', quantity: 0 }], addressId: 'a', requestId: 'r' }), /invalid/);
  assert.throws(() => buildCheckoutPayload({ items: [{ productId: 'p', quantity: 1.234 }], addressId: 'a', requestId: 'r' }), /invalid/);
  assert.doesNotThrow(() => buildCheckoutPayload({ items: [{ productId: 'p', quantity: 0.29 }], addressId: 'a', requestId: 'r' }));
  assert.throws(() => buildCheckoutPayload({ items: [{ productId: 'p', quantity: 10000000000 }], addressId: 'a', requestId: 'r' }), /invalid/);
});

test('coordinate pair is optional but must be complete and within geographic bounds', () => {
  assert.equal(validateCoordinatePair('', ''), '');
  assert.match(validateCoordinatePair('7.1', ''), /both/);
  assert.match(validateCoordinatePair('91', '125'), /valid latitude/);
  assert.equal(validateCoordinatePair('7.1', '125.4'), '');
  assert.equal(validateCoordinatePair('  ', '  '), '');
});
