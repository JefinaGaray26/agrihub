
import { supabase } from './supabaseClient.js';
import {
  buildCheckoutPayload,
  buildCheckoutPreviewPayload,
} from './orderRules.js';

const ADDRESS_COLUMNS =
  'id, customer_id, label, recipient_name, phone, province, city_municipality, barangay, street_address, latitude, longitude, is_default, created_at, updated_at';

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export async function listMyAddresses() {
  const client = requireClient();
  const { data, error } = await client
    .from('customer_addresses')
    .select(ADDRESS_COLUMNS)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveMyAddress(userId, values) {
  const client = requireClient();
  const payload = {
    customer_id: userId,
    label: values.label,
    recipient_name: values.recipient_name.trim(),
    phone: values.phone.trim(),
    province: values.province.trim(),
    city_municipality: values.city_municipality.trim(),
    barangay: values.barangay.trim(),
    street_address: values.street_address.trim(),
    latitude: String(values.latitude ?? '').trim() === '' ? null : Number(values.latitude),
    longitude: String(values.longitude ?? '').trim() === '' ? null : Number(values.longitude),
    is_default: Boolean(values.is_default),
  };

  if (payload.is_default) {
    const { error: clearError } = await client
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', userId);

    if (clearError) throw clearError;
  }

  let query = client.from('customer_addresses');
  query = values.id
    ? query.update(payload).eq('id', values.id).eq('customer_id', userId)
    : query.insert(payload);

  const { data, error } = await query.select(ADDRESS_COLUMNS).single();
  if (error) throw error;
  return data;
}

export async function removeMyAddress(userId, addressId) {
  const { error } = await requireClient()
    .from('customer_addresses')
    .delete()
    .eq('id', addressId)
    .eq('customer_id', userId);

  if (error) throw error;
}

export async function setDefaultAddress(userId, addressId) {
  const client = requireClient();

  const { error: clearError } = await client
    .from('customer_addresses')
    .update({ is_default: false })
    .eq('customer_id', userId);

  if (clearError) throw clearError;

  const { error } = await client
    .from('customer_addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('customer_id', userId);

  if (error) throw error;
}

export async function checkoutCart({ items, addressId, notes, requestId }) {
  const payload = buildCheckoutPayload({ items, addressId, notes, requestId });
  const { data, error } = await requireClient().rpc('checkout_orders', payload);

  if (error) throw error;

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(
      'Checkout returned no order confirmation. Check your order history before trying again.',
    );
  }

  return data;
}

export async function previewCheckout({ items, addressId }) {
  const payload = buildCheckoutPreviewPayload({ items, addressId });
  const { data, error } = await requireClient().rpc(
    'preview_checkout_shipping',
    payload,
  );

  if (error) throw error;

  if (!Array.isArray(data)) {
    throw new Error('Shipping preview returned an invalid response.');
  }

  return data;
}

// Names for a list of profile ids, for the administrator's order screens.
// It reads only id, full_name and farm_name (never e-mail or phone). The existing
// "Admin reads all profiles" policy allows this for administrators only; for any other
// role the database returns nothing, so no extra access is created.
export async function fetchProfileNames(ids) {
  const uniqueIds = [...new Set((ids || []).filter(Boolean))];
  if (!uniqueIds.length) return {};

  const { data, error } = await requireClient()
    .from('profiles')
    .select('id, full_name, farm_name')
    .in('id', uniqueIds);

  if (error) throw error;
  return Object.fromEntries((data || []).map((profile) => [profile.id, profile]));
}

export async function listOrders({ role, userId }) {
  const client = requireClient();
  let query = client
    .from('orders')
    .select('id, customer_id, farmer_id, status, payment_method, payment_status, paid_at, delivery_address, delivery_address_snapshot, delivery_zone_id, shipping_fee, notes, created_at, updated_at, cancelled_at, cancel_reason, order_items(order_id, product_id, quantity, unit_price)')
    .order('created_at', { ascending: false });

  if (role === 'customer') query = query.eq('customer_id', userId);
  if (role === 'farmer') query = query.eq('farmer_id', userId);

  const { data, error } = await query;
  if (error) throw error;

  const productIds = [
    ...new Set(
      (data || []).flatMap((order) =>
        (order.order_items || []).map((item) => item.product_id),
      ),
    ),
  ];

  let productsById = {};

  if (productIds.length) {
    const { data: products, error: productsError } = await client
      .from('products')
      .select('id, name, unit')
      .in('id', productIds);

    if (productsError) throw productsError;

    productsById = Object.fromEntries(
      (products || []).map((product) => [product.id, product]),
    );
  }

  let partiesByOrder = {};
  let deliveryContactsByOrder = {};
  let adminNames = {};

  // Administrators monitor orders only. They read buyer and farm names straight from
  // profiles (allowed by the admin read policy) and never receive delivery contact details.
  if (role === 'admin' && data?.length) {
    // If the names cannot be read, the orders are still listed with generic labels.
    adminNames = await fetchProfileNames(
      data.flatMap((order) => [order.customer_id, order.farmer_id]),
    ).catch(() => ({}));
  }

  if (role !== 'admin' && data?.length) {
    const orderIds = data.map((order) => order.id);

    const [
      { data: parties, error: partiesError },
      { data: contacts, error: contactsError },
    ] = await Promise.all([
      client.rpc('get_order_parties', { p_order_ids: orderIds }),
      client.rpc('get_order_delivery_contacts', { p_order_ids: orderIds }),
    ]);

    if (partiesError) throw partiesError;
    if (contactsError) throw contactsError;

    partiesByOrder = Object.fromEntries(
      (parties || []).map((party) => [party.order_id, party]),
    );

    deliveryContactsByOrder = Object.fromEntries(
      (contacts || []).map((contact) => [contact.order_id, contact]),
    );
  }

  return (data || []).map((order) => ({
    ...order,
    party: role === 'admin' ? adminNames[order.farmer_id] || null : partiesByOrder[order.id] || null,
    customerProfile: role === 'admin' ? adminNames[order.customer_id] || null : null,
    farmerProfile: role === 'admin' ? adminNames[order.farmer_id] || null : null,
    deliveryContact: deliveryContactsByOrder[order.id] || null,
    order_items: (order.order_items || []).map((item) => ({
      ...item,
      product: productsById[item.product_id] || null,
    })),
  }));
}

export async function cancelOrder(orderId, reason = 'Customer requested cancellation.') {
  const { data, error } = await requireClient().rpc('cancel_order', {
    p_order_id: orderId,
    p_reason: reason,
  });

  if (error) throw error;
  return Boolean(data);
}

export async function advanceOrder(orderId, status) {
  const { data, error } = await requireClient().rpc('advance_order_status', {
    p_order_id: orderId,
    p_new_status: status,
  });

  if (error) throw error;
  return Boolean(data);
}

export async function confirmCodPayment(orderId) {
  const { data, error } = await requireClient().rpc('confirm_cod_payment', {
    p_order_id: orderId,
  });

  if (error) throw error;
  return Boolean(data);
}

export async function listAdminFarmers() {
  const { data, error } = await requireClient()
    .from('profiles')
    .select('id, full_name, farm_name, is_active')
    .eq('role', 'farmer')
    .eq('is_active', true)
    .order('farm_name');

  if (error) throw error;
  return data || [];
}

export async function listDeliverySetup() {
  const client = requireClient();

  const [zonesResult, ratesResult, farmersResult, locationsResult] =
    await Promise.all([
      client.from('delivery_zones').select('*').order('province').order('city_municipality').order('barangay'),
      client.from('shipping_rates').select('*').order('created_at', { ascending: false }),
      listAdminFarmers(),
      client.from('farmer_locations').select('farmer_id, province, city_municipality, barangay, street_address'),
    ]);

  if (zonesResult.error) throw zonesResult.error;
  if (ratesResult.error) throw ratesResult.error;
  if (locationsResult.error) throw locationsResult.error;

  const locationsByFarmer = Object.fromEntries(
    (locationsResult.data || []).map((location) => [
      location.farmer_id,
      location,
    ]),
  );

  const farmers = farmersResult.map((farmer) => ({
    ...farmer,
    location: locationsByFarmer[farmer.id] || null,
  }));

  return {
    zones: zonesResult.data || [],
    rates: ratesResult.data || [],
    farmers,
  };
}

export async function saveDeliveryZone(values) {
  const payload = {
    province: values.province.trim(),
    city_municipality: values.city_municipality.trim(),
    barangay: values.barangay.trim() || null,
    is_active: Boolean(values.is_active),
  };

  const query = values.id
    ? requireClient().from('delivery_zones').update(payload).eq('id', values.id)
    : requireClient().from('delivery_zones').insert(payload);

  const { data, error } = await query.select('*').single();

  if (error) throw error;
  return data;
}

export async function saveShippingRate(values) {
  const { data, error } = await requireClient()
    .from('shipping_rates')
    .upsert(
      {
        farmer_id: values.farmer_id,
        zone_id: values.zone_id,
        amount: Number(values.amount),
        is_active: Boolean(values.is_active),
      },
      { onConflict: 'farmer_id,zone_id' },
    )
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function saveFarmerLocation(farmerId, values) {
  const payload = {
    farmer_id: farmerId,
    province: values.province.trim(),
    city_municipality: values.city_municipality.trim(),
    barangay: values.barangay.trim(),
    street_address: values.street_address.trim(),
    latitude: String(values.latitude ?? '').trim() === '' ? null : Number(values.latitude),
    longitude: String(values.longitude ?? '').trim() === '' ? null : Number(values.longitude),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await requireClient()
    .from('farmer_locations')
    .upsert(payload, { onConflict: 'farmer_id' })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function getFarmerLocation(farmerId) {
  const { data, error } = await requireClient()
    .from('farmer_locations')
    .select('*')
    .eq('farmer_id', farmerId)
    .maybeSingle();

  if (error) throw error;
  return data;
}
