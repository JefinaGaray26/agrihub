// One place that describes the three roles: where each lands after login,
// how it is labelled, and which navigation links it sees.
// Later milestones add more links here.
export const ROLE_HOME = {
  admin: '/admin',
  farmer: '/farmer',
  customer: '/customer',
};

export const ROLE_LABEL = {
  admin: 'Administrator',
  farmer: 'Farmer',
  customer: 'Customer',
};

export const NAV_BY_ROLE = {
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/orders', label: 'Orders', end: false },
    { to: '/admin/delivery', label: 'Delivery setup', end: false },
  ],
  // end: false means the link stays highlighted on its sub-pages (for example /farmer/products/new).
  farmer: [
    { to: '/farmer', label: 'Dashboard' },
    { to: '/farmer/products', label: 'Products', end: false },
    { to: '/farmer/harvests', label: 'Harvests', end: false },
    { to: '/farmer/inventory', label: 'Inventory', end: false },
    { to: '/farmer/stock-history', label: 'Stock history', end: false },
    { to: '/farmer/orders', label: 'Orders', end: false },
    { to: '/farmer/location', label: 'Farm location', end: false },
  ],
  customer: [
    { to: '/customer', label: 'Dashboard' },
    { to: '/customer/marketplace', label: 'Marketplace', end: false },
    // badge: 'cart' shows the number of products in the cart next to the label.
    { to: '/customer/cart', label: 'Cart', end: false, badge: 'cart' },
    { to: '/customer/orders', label: 'My orders', end: false },
    { to: '/customer/addresses', label: 'Addresses', end: false },
  ],
};
