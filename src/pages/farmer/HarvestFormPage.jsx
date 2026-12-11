import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import {
  createHarvest,
  firstOf,
  getMyHarvest,
  listMyProductsForSelect,
  updateHarvestDetails,
} from '../../lib/farmerData.js';
import { formatQuantity } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import {
  HARVEST_GRADES,
  todayLocalDate,
  toHarvestDetailsPayload,
  toHarvestPayload,
  validateHarvest,
  validateHarvestDetails,
} from '../../lib/validators.js';

// One page for "Record harvest" (/farmer/harvests/new) and "Edit details" (/farmer/harvests/:id/edit).
export default function HarvestFormPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const isEdit = Boolean(id);

  const { data, loading, error, reload } = useLoad(async () => {
    const [products, harvest] = await Promise.all([
      isEdit ? [] : listMyProductsForSelect(profile.id),
      isEdit ? getMyHarvest(id, profile.id) : null,
    ]);
    return { products, harvest };
  }, [id, profile.id]);

  const backLink = (
    <Link className="btn btn-ghost" to="/farmer/harvests">
      Back to my harvests
    </Link>
  );

  if (loading && !data) {
    return <InlineLoader label="Loading…" />;
  }
  if (error) {
    return (
      <div className="stack">
        <Alert kind="error">{error}</Alert>
        <div>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!data) {
    return null;
  }
  if (isEdit && !data.harvest) {
    // Wrong id, or the harvest belongs to someone else (the database hides it).
    return (
      <EmptyState title="Harvest not found" action={backLink}>
        This harvest does not exist or is not yours.
      </EmptyState>
    );
  }
  if (isEdit && data.harvest.status !== 'active') {
    return (
      <EmptyState title="This harvest is voided" action={backLink}>
        A voided harvest is kept as a record and cannot be edited.
      </EmptyState>
    );
  }
  if (!isEdit && data.products.length === 0) {
    return (
      <EmptyState
        title="Add a product first"
        action={
          <Link className="btn btn-primary" to="/farmer/products/new">
            Add product
          </Link>
        }
      >
        A harvest is recorded for one of your products, and you do not have any yet.
      </EmptyState>
    );
  }

  return <HarvestForm key={id || 'new'} products={data.products} harvest={data.harvest} />;
}

function HarvestForm({ products, harvest }) {
  const navigate = useNavigate();
  const isEdit = Boolean(harvest);
  const today = todayLocalDate();

  const [values, setValues] = useState({
    productId: '',
    harvestDate: harvest ? harvest.harvest_date : today,
    quantity: '',
    location: harvest ? harvest.location : '',
    // No default grade: the farmer must choose one.
    qualityGrade: harvest ? harvest.quality_grade : '',
    notes: harvest && harvest.notes ? harvest.notes : '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const found = isEdit ? validateHarvestDetails(values) : validateHarvest(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await updateHarvestDetails(harvest.id, toHarvestDetailsPayload(values));
        navigate('/farmer/harvests', { state: { flash: 'Harvest details updated.' } });
      } else {
        await createHarvest(toHarvestPayload(values));
        const product = products.find((item) => item.id === values.productId);
        navigate('/farmer/harvests', {
          state: {
            flash: `Harvest recorded${product ? ` for ${product.name}` : ''}. The database adds this quantity to your stock automatically.`,
          },
        });
      }
    } catch (err) {
      setFormError(friendlyDbError(err));
      setSaving(false);
    }
  }

  const harvestProduct = harvest ? firstOf(harvest.products) : null;

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Farmer</p>
        <h1 className="h1">{isEdit ? 'Edit harvest details' : 'Record harvest'}</h1>
      </div>

      <form className="card card-form stack" onSubmit={handleSubmit} noValidate>
        {formError && <Alert kind="error">{formError}</Alert>}

        {isEdit ? (
          <>
            <dl className="detail-list">
              <div>
                <dt>Product</dt>
                <dd>{harvestProduct ? harvestProduct.name : '—'}</dd>
              </div>
              <div>
                <dt>Quantity</dt>
                <dd>{formatQuantity(harvest.quantity, harvestProduct ? harvestProduct.unit : '')}</dd>
              </div>
            </dl>
            <p className="muted">
              The product and quantity cannot be edited here. To change the quantity, use <strong>Correct quantity</strong>{' '}
              on the harvest list.
            </p>
          </>
        ) : (
          <>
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
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.unit})
                </option>
              ))}
            </FormField>
            <FormField
              id="quantity"
              label="Quantity harvested"
              type="text"
              inputMode="decimal"
              value={values.quantity}
              onChange={handleChange}
              error={errors.quantity}
              hint="In the product's unit, above zero, up to 2 decimal places. For example 12.5."
              required
            />
          </>
        )}

        <FormField
          id="harvestDate"
          label="Harvest date"
          type="date"
          max={today}
          value={values.harvestDate}
          onChange={handleChange}
          error={errors.harvestDate}
          hint="Today or an earlier date."
          required
        />
        <FormField
          id="location"
          label="Harvest location"
          value={values.location}
          onChange={handleChange}
          error={errors.location}
          maxLength={200}
          hint="For example the field or plot name."
          required
        />
        <FormField
          id="qualityGrade"
          label="Quality grade"
          as="select"
          value={values.qualityGrade}
          onChange={handleChange}
          error={errors.qualityGrade}
          required
        >
          <option value="">Choose a grade</option>
          {HARVEST_GRADES.map((grade) => (
            <option key={grade} value={grade}>
              Grade {grade}
            </option>
          ))}
        </FormField>
        <FormField
          id="notes"
          label="Notes (optional)"
          as="textarea"
          rows={3}
          value={values.notes}
          onChange={handleChange}
          error={errors.notes}
          maxLength={500}
        />

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Record harvest'}
          </button>
          <Link className="btn btn-ghost" to="/farmer/harvests">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
