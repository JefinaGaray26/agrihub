import { useState } from 'react';
import Alert from './Alert.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import FormField from './FormField.jsx';
import { friendlyDbError } from '../lib/dbErrors.js';
import { voidHarvest } from '../lib/farmerData.js';
import { formatDate, formatQuantity } from '../lib/format.js';
import { validateVoidReason } from '../lib/validators.js';

// "Void harvest" confirmation. "harvest" is { id, quantity, productName, unit, harvestDate }, or null when closed.
// The change is made by the database function void_harvest. Nothing is simulated.
export default function VoidHarvestDialog({ harvest, onClose, onDone }) {
  if (!harvest) {
    return null;
  }
  return <VoidForm key={harvest.id} harvest={harvest} onClose={onClose} onDone={onDone} />;
}

function VoidForm({ harvest, onClose, onDone }) {
  const [values, setValues] = useState({ reason: '' });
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
    const found = validateVoidReason(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setBusy(true);
    try {
      await voidHarvest(harvest.id, values.reason);
      onDone('Harvest voided. The database removed its quantity from your stock and recorded the change.');
    } catch (err) {
      setApiError(friendlyDbError(err));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title="Void this harvest?"
      confirmLabel="Void harvest"
      danger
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
          <strong>{harvest.productName}</strong>, harvested on {formatDate(harvest.harvestDate)}:{' '}
          <strong>{formatQuantity(harvest.quantity, harvest.unit)}</strong>.
        </p>
        <p>What will happen:</p>
        <ul className="plain-list">
          <li>The harvest is marked as voided and cannot be edited or corrected again.</li>
          <li>
            Its quantity ({formatQuantity(harvest.quantity, harvest.unit)}) is removed from the stock of this product.
          </li>
          <li>The change is written to the stock history and cannot be undone. To fix a mistake, record a new harvest.</li>
          <li>If part of this harvest has already been sold, the database will refuse to void it.</li>
        </ul>

        {apiError && <Alert kind="error">{apiError}</Alert>}

        <FormField
          id="reason"
          label="Reason for voiding"
          as="textarea"
          rows={3}
          value={values.reason}
          onChange={handleChange}
          error={errors.reason}
          hint="At least 5 characters. This is kept in the harvest history."
          required
        />
      </form>
    </ConfirmDialog>
  );
}
