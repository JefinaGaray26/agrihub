// Turns raw database / network errors into short, friendly messages.
// "context" tells us what the user was doing, so the message can be more helpful:
//   'save-product'   - creating or editing a product
//   'delete-product' - deleting a product
export function friendlyDbError(error, context = '') {
  if (!error) {
    return 'Something went wrong. Please try again.';
  }

  const code = error.code || '';
  const text = (error.message || '').toLowerCase();

  // A rule written inside a database function (RAISE EXCEPTION) already has a readable message.
  if (code === 'P0001' && error.message) {
    return error.message;
  }

  // 23505 = unique rule broken (for example two products with the same name).
  if (code === '23505' || text.includes('duplicate key')) {
    if (context === 'save-product' || text.includes('products_farmer_name_key')) {
      return 'You already have a product with this name. Please choose a different name.';
    }
    return 'This value already exists. Please use a different one.';
  }

  // 23503 = a foreign key blocks the action (the record is still used elsewhere).
  if (code === '23503' || text.includes('foreign key')) {
    if (context === 'delete-product') {
      return 'This product has harvest, stock or order history, so it cannot be deleted. Unlist it instead.';
    }
    return 'This record is linked to other records, so the action is not allowed.';
  }

  // 42501 = permission denied or blocked by row level security.
  if (code === '42501' || text.includes('row-level security') || text.includes('permission denied')) {
    return 'You do not have permission to do that.';
  }

  // 23514 = a CHECK rule failed (for example a price of zero).
  if (code === '23514') {
    return 'One of the values is not allowed. Please check the form and try again.';
  }

  // 22003 = number too large for the column.
  if (code === '22003' || text.includes('out of range')) {
    return 'One of the numbers is too large.';
  }

  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Could not reach the server. Check your internet connection and try again.';
  }

  return error.message || 'Something went wrong. Please try again.';
}
