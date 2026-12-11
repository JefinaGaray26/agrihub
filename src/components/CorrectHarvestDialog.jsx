import { useState } from 'react';
import Alert from './Alert.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import FormField from './FormField.jsx';
import { friendlyDbError } from '../lib/dbErrors.js';
import { correctHarvestQuantity } from '../lib/farmerData.js';
import { formatQuantity } from '../lib/format.js';
import { validateCorrection } from '../lib/validators.js';

// "Correct quantity" window. "harvest" is { id, quantity, productName, unit }, or null when closed.
// The change is made by the database function correct_harvest_quantity. Nothing is simulated:
// the dialog only closes with a success message after Supabase confirms the call worked.
export default function CorrectHarvestDialog({ harvest, onClose, onDone }) {
  if (!harvest) {
    return null;
  }
  // The key gives every harvest a fresh form (empty fields, no old errors).
  return <CorrectForm key={harvest.id} harvest={harvest} onClose={onClose} onDone={onDone} />;
}

function CorrectForm({ harvest, onClose, onDone }) {
  const [values, setValues] = useState({ newQuantity: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setApiError('');
  }

  async function handleConfirm() {
    setApiError('');
    const found = validateCorrection(values, harvest.quantity);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setBusy(true);
    try {
      await correctHarvestQuantity(harvest.id, values.newQuantity, values.reason);
      onDone(
        `Quantity corrected to ${formatQuantity(values.newQuantity.trim(), harvest.unit)}. The database adjusted the stock and recorded the change.`,
      );
    } catch (err) {
      // Show the real message from the database (for example, part of the harvest is already sold).
      setApiError(friendlyDbError(err));
      setBusy(false);
    }
  }

  // A preview only: the database works out the real stock change.
  const newNumber = Number(values.newQuantity.trim());
  const showPreview = values.newQuantity.trim() !== '' && Number.isFinite(newNumber) && newNumber > 0;
  const difference = newNumber - Number(harvest.quantity);

  return (
    <ConfirmDialog
      open
      title="Correct harvest quantity"
      confirmLabel="Correct quantity"
      busy={busy}
      onConfirm={handleConfirm}
      onCancel={onClose}
    >
      <form
        className="stack"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleConfirm();
        }}
      >
        <p>
          <strong>{harvest.productName}</strong>: the recorded quantity is{' '}
          <strong>{formatQuantity(harvest.quantity, harvest.unit)}</strong>.
        </p>
        <p className="muted">
          Only the difference is added to or removed from your stock, and it is written to the stock history. If part of
          this harvest has already been sold, the database will refuse the correction.
        </p>

        {apiError && <Alert kind="error">{apiError}</Alert>}

        <FormField
          id="newQuantity"
          label={`New quantity (${harvest.unit})`}
          type="text"
          inputMode="decimal"
          value={values.newQuantity}
          onChange={handleChange}
          error={errors.newQuantity}
          required
        />
        {showPreview && Number.isFinite(difference) && difference !== 0 && (
          <p className="field-hint">
            Preview of the stock change: {difference > 0 ? '+' : ''}
            {formatQuantity(difference, harvest.unit)}
          </p>
        )}
        <FormField
          id="reason"
          label="Reason for the correction"
          as="textarea"
          rows={3}
          value={values.reason}
          onChange={handleChange}
          error={errors.reason}
          hint="At least 5 characters. This is kept in the stock history."
          required
        />
      </form>
    </ConfirmDialog>
  );
}
