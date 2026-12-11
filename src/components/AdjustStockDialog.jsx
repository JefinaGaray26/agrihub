import { useState } from 'react';
import Alert from './Alert.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import FormField from './FormField.jsx';
import { friendlyDbError } from '../lib/dbErrors.js';
import { manualStockAdjustment } from '../lib/farmerData.js';
import { formatQuantity } from '../lib/format.js';
import { formatSignedQuantity } from '../lib/stock.js';
import { toSignedChange, validateAdjustment } from '../lib/validators.js';

// Manual stock adjustment in two steps: 1) fill in the form, 2) review and confirm.
// "adjusting" is { productId } (the product to preselect, or '') while open, and null when closed.
// "products" are the normalized inventory rows (productId, name, unit, quantity).
// The change is made ONLY by the database function manual_stock_adjustment. Nothing is simulated.
export default function AdjustStockDialog({ adjusting, products, onClose, onDone }) {
  if (!adjusting) {
    return null;
  }
  return (
    <AdjustForm
      key={adjusting.productId || 'none'}
      initialProductId={adjusting.productId}
      products={products}
      onClose={onClose}
      onDone={onDone}
    />
  );
}

function AdjustForm({ initialProductId, products, onClose, onDone }) {
  const [step, setStep] = useState('form');
  const [values, setValues] = useState({ productId: initialProductId, direction: 'add', quantity: '', note: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);

  const product = products.find((item) => item.productId === values.productId);
  const change = toSignedChange(values.direction, values.quantity);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setApiError('');
  }

  function handleReview() {
    const found = validateAdjustment(values);
    setErrors(found);
    if (Object.keys(found).length === 0) {
      setStep('review');
    }
  }

  async function handleConfirm() {
    setApiError('');
    setBusy(true);
    try {
      await manualStockAdjustment(values);
      onDone(
        `Stock adjusted by ${formatSignedQuantity(change, product ? product.unit : '')} for ${product ? product.name : 'the product'}. The change is in the stock history.`,
      );
    } catch (err) {
      // The database decides, for example when stock would go below zero. Show its message.
      setApiError(friendlyDbError(err));
      setBusy(false);
    }
  }

  if (step === 'review') {
    const expected = product ? Number(product.quantity) + change : null;
    return (
      <ConfirmDialog
        open
        title="Review the adjustment"
        confirmLabel="Confirm adjustment"
        cancelLabel="Back"
        danger={values.direction === 'subtract'}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setStep('form')}
      >
        <div className="stack">
          {apiError && <Alert kind="error">{apiError}</Alert>}
          <dl className="detail-list">
            <div>
              <dt>Product</dt>
              <dd>{product ? product.name : '—'}</dd>
            </div>
            <div>
              <dt>Change</dt>
              <dd>{formatSignedQuantity(change, product ? product.unit : '')}</dd>
            </div>
            <div>
              <dt>Stock now</dt>
              <dd>{product ? formatQuantity(product.quantity, product.unit) : '—'}</dd>
            </div>
            <div>
              <dt>Expected after</dt>
              <dd>{expected === null ? '—' : formatQuantity(expected, product.unit)}</dd>
            </div>
            <div>
              <dt>Reason</dt>
              <dd>{values.note.trim()}</dd>
            </div>
          </dl>
          {expected !== null && expected < 0 && (
            <Alert kind="error">This would make the stock negative, so the database is expected to refuse it.</Alert>
          )}
          <p className="muted">
            The number above is only a preview. The database makes the final check and records the change in the stock
            history. It cannot be undone, but you can make another adjustment.
          </p>
        </div>
      </ConfirmDialog>
    );
  }

  return (
    <ConfirmDialog
      open
      title="Adjust stock manually"
      confirmLabel="Review adjustment"
      onConfirm={handleReview}
      onCancel={onClose}
    >
      <form
        className="stack"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleReview();
        }}
      >
        <p className="muted">
          Use this for things a harvest does not explain, such as spoilage, loss or a recount. Every adjustment needs a
          reason and is kept in the stock history.
        </p>

        <FormField
          id="productId"
          label="Product"
          as="select"
          value={values.productId}
          onChange={handleChange}
          error={errors.productId}
          required
        >
          <option value="">Choose a product</option>
          {products.map((item) => (
            <option key={item.productId} value={item.productId}>
              {item.name} (now {formatQuantity(item.quantity, item.unit)})
            </option>
          ))}
        </FormField>

        <fieldset className="radio-group">
          <legend>What do you want to do?</legend>
          <label className="radio-option">
            <input type="radio" name="direction" value="add" checked={values.direction === 'add'} onChange={handleChange} />
            <span>Add stock</span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="direction"
              value="subtract"
              checked={values.direction === 'subtract'}
              onChange={handleChange}
            />
            <span>Subtract stock</span>
          </label>
          {errors.direction && <p className="field-error">{errors.direction}</p>}
        </fieldset>

        <FormField
          id="quantity"
          label={`Quantity${product ? ` (${product.unit})` : ''}`}
          type="text"
          inputMode="decimal"
          value={values.quantity}
          onChange={handleChange}
          error={errors.quantity}
          hint="Above zero, up to 2 decimal places."
          required
        />
        <FormField
          id="note"
          label="Reason"
          as="textarea"
          rows={3}
          value={values.note}
          onChange={handleChange}
          error={errors.note}
          hint="At least 5 characters that are not spaces."
          required
        />
      </form>
    </ConfirmDialog>
  );
}
