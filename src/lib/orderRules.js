
function cleanCheckoutItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cart must contain at least one item.');
  }

  return items.map((item) => {
    const quantity = Number(item.quantity);

    if (
      !item.productId ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity >= 10000000000 ||
      Math.abs(quantity * 100 - Math.round(quantity * 100)) > 1e-8
    ) {
      throw new Error('Cart contains an invalid product or quantity.');
    }

    return { product_id: item.productId, quantity };
  });
}

export function buildCheckoutPayload({ items, addressId, notes = '', requestId }) {
  if (!addressId) throw new Error('Select a saved delivery address.');
  if (!requestId) throw new Error('Checkout request ID is required.');

  return {
    p_items: cleanCheckoutItems(items),
    p_address_id: addressId,
    p_notes: String(notes || '').trim() || null,
    p_checkout_request_id: requestId,
  };
}

export function buildCheckoutPreviewPayload({ items, addressId }) {
  if (!addressId) throw new Error('Select a saved delivery address.');

  return {
    p_items: cleanCheckoutItems(items),
    p_address_id: addressId,
  };
}

export function validateCoordinatePair(latitude, longitude) {
  const latText = latitude === null || latitude === undefined ? '' : String(latitude).trim();
  const lonText = longitude === null || longitude === undefined ? '' : String(longitude).trim();

  if (!latText && !lonText) return '';

  if (!latText || !lonText) {
    return 'Enter both latitude and longitude, or leave both blank.';
  }

  const lat = Number(latText);
  const lon = Number(lonText);

  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lon) ||
    lon < -180 ||
    lon > 180
  ) {
    return 'Enter valid latitude (-90 to 90) and longitude (-180 to 180).';
  }

  return '';
}
