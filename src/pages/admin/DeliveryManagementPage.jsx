import { useState } from 'react';
import Alert from '../../components/Alert.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listDeliverySetup, saveDeliveryZone, saveShippingRate } from '../../lib/orderData.js';
import { formatPeso } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';

const NEW_ZONE = { province: '', city_municipality: '', barangay: '', is_active: false };
const NEW_RATE = { farmer_id: '', zone_id: '', amount: '', is_active: true };

export default function DeliveryManagementPage() {
  const { data, loading, error, reload } = useLoad(listDeliverySetup, []);
  const [zone, setZone] = useState(NEW_ZONE);
  const [rate, setRate] = useState(NEW_RATE);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function saveZone(event) {
    event.preventDefault(); setBusy(true); setMessage(null);
    try { await saveDeliveryZone(zone); setZone(NEW_ZONE); setMessage({ kind: 'success', text: 'Delivery zone saved.' }); await reload(); }
    catch (saveError) { setMessage({ kind: 'error', text: `Could not save zone. ${saveError.message}` }); }
    finally { setBusy(false); }
  }
  async function toggleZone(item) {
    setBusy(true); setMessage(null);
    try { await saveDeliveryZone({ ...item, is_active: !item.is_active }); setMessage({ kind: 'success', text: 'Delivery zone status updated.' }); await reload(); }
    catch (saveError) { setMessage({ kind: 'error', text: `Could not update zone. ${saveError.message}` }); }
    finally { setBusy(false); }
  }
  async function toggleRate(item) {
    setBusy(true); setMessage(null);
    try { await saveShippingRate({ ...item, amount: item.amount, is_active: !item.is_active }); setMessage({ kind: 'success', text: 'Shipping rate status updated.' }); await reload(); }
    catch (saveError) { setMessage({ kind: 'error', text: `Could not update rate. ${saveError.message}` }); }
    finally { setBusy(false); }
  }
  async function saveRate(event) {
    event.preventDefault(); setBusy(true); setMessage(null);
    try { await saveShippingRate(rate); setRate(NEW_RATE); setMessage({ kind: 'success', text: 'Shipping rate saved.' }); await reload(); }
    catch (saveError) { setMessage({ kind: 'error', text: `Could not save shipping rate. ${saveError.message}` }); }
    finally { setBusy(false); }
  }

  return <div className="stack-lg"><div><p className="eyebrow">Administrator</p><h1 className="h1">Delivery zones & shipping rates</h1><p className="muted">Only active zones and active farmer rates can be used at checkout. Enter the actual rates approved by your project administrator.</p></div>{message && <Alert kind={message.kind}>{message.text}</Alert>}{loading && !data && <InlineLoader label="Loading delivery settings…" />}{error && <Alert kind="error">{error}</Alert>}{data && <>
    <form className="card stack" onSubmit={saveZone}><h2 className="h3">Add a delivery zone</h2><div className="form-grid-two"><FormField id="zone-province" label="Province" value={zone.province} onChange={(event) => setZone((old) => ({ ...old, province: event.target.value }))} required /><FormField id="zone-city" label="City / Municipality" value={zone.city_municipality} onChange={(event) => setZone((old) => ({ ...old, city_municipality: event.target.value }))} required /><FormField id="zone-barangay" label="Barangay (optional — blank means whole city/municipality)" value={zone.barangay} onChange={(event) => setZone((old) => ({ ...old, barangay: event.target.value }))} /></div><label className="check-row"><input type="checkbox" checked={zone.is_active} onChange={(event) => setZone((old) => ({ ...old, is_active: event.target.checked }))} /> Activate this zone</label><button className="btn btn-primary" disabled={busy}>Save delivery zone</button></form>
    <section className="card stack"><h2 className="h3">Configured zones</h2>{data.zones.length === 0 ? <p className="muted">No zones configured yet.</p> : data.zones.map((item) => <div className="row-between list-row" key={item.id}><span>{item.barangay ? `${item.barangay}, ` : ''}{item.city_municipality}, {item.province}</span><StatusBadge kind={item.is_active ? 'success' : 'neutral'}>{item.is_active ? 'Active' : 'Inactive'}</StatusBadge><button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => toggleZone(item)}>{item.is_active ? 'Deactivate' : 'Activate'}</button></div>)}</section>
    <form className="card stack" onSubmit={saveRate}><h2 className="h3">Set a farmer shipping rate</h2>{data.farmers.filter((farmer) => farmer.location).length === 0 || data.zones.length === 0 ? <p className="muted">Farmers must save their structured farm location and the administrator must add a delivery zone before setting rates.</p> : <><FormField id="rate-farmer" label="Farmer" as="select" value={rate.farmer_id} onChange={(event) => setRate((old) => ({ ...old, farmer_id: event.target.value }))} required><option value="">Select farmer</option>{data.farmers.filter((farmer) => farmer.location).map((farmer) => <option key={farmer.id} value={farmer.id}>{farmer.farm_name || farmer.full_name} — {farmer.location.city_municipality}, {farmer.location.province}</option>)}</FormField><FormField id="rate-zone" label="Destination zone" as="select" value={rate.zone_id} onChange={(event) => setRate((old) => ({ ...old, zone_id: event.target.value }))} required><option value="">Select zone</option>{data.zones.map((item) => <option key={item.id} value={item.id}>{item.barangay ? `${item.barangay}, ` : ''}{item.city_municipality}, {item.province}{item.is_active ? '' : ' (inactive)'}</option>)}</FormField><FormField id="rate-amount" label="Shipping fee (PHP)" type="number" min="0" step="0.01" value={rate.amount} onChange={(event) => setRate((old) => ({ ...old, amount: event.target.value }))} required /><label className="check-row"><input type="checkbox" checked={rate.is_active} onChange={(event) => setRate((old) => ({ ...old, is_active: event.target.checked }))} /> Activate this rate</label><button className="btn btn-primary" disabled={busy}>Save shipping rate</button></>}</form>
    <section className="card stack"><h2 className="h3">Existing shipping rates</h2>{data.rates.length === 0 ? <p className="muted">No shipping rates configured yet.</p> : data.rates.map((item) => { const farmer = data.farmers.find((entry) => entry.id === item.farmer_id); const zoneItem = data.zones.find((entry) => entry.id === item.zone_id); return <div className="row-between list-row" key={item.id}><span>{farmer?.farm_name || farmer?.full_name || 'Farmer'}{farmer?.location ? ` (${farmer.location.city_municipality}, ${farmer.location.province})` : ''} → {zoneItem ? `${zoneItem.city_municipality}, ${zoneItem.province}` : 'Zone'} · <strong>{formatPeso(item.amount)}</strong></span><StatusBadge kind={item.is_active ? 'success' : 'neutral'}>{item.is_active ? 'Active' : 'Inactive'}</StatusBadge><button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => toggleRate(item)}>{item.is_active ? 'Deactivate' : 'Activate'}</button></div>; })}</section>
  </>}</div>;
}
