import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import { createProduct, getMyProduct, listCategories, updateMyProduct } from '../../lib/farmerData.js';
import { PRODUCT_UNITS, toProductPayload, validateProduct } from '../../lib/validators.js';
import { useLoad } from '../../lib/useLoad.js';

// One page for both "Add product" (/farmer/products/new) and "Edit product" (/farmer/products/:id/edit).
export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { data, loading, error, reload } = useLoad(async () => {
    const [categories, product] = await Promise.all([listCategories(), isEdit ? getMyProduct(id) : null]);
    return { categories, product };
  }, [id]);

  const backLink = (
    <Link className="btn btn-ghost" to="/farmer/products">
      Back to my products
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
  if (isEdit && !data.product) {
    // Either the id is wrong or the product belongs to someone else (the database hides it).
    return (
      <EmptyState title="Product not found" action={backLink}>
        This product does not exist or is not yours.
      </EmptyState>
    );
  }
  if (data.categories.length === 0) {
    return (
      <EmptyState title="No categories yet" action={backLink}>
        Products need a category. Please ask an administrator to add categories first.
      </EmptyState>
    );
  }

  return <ProductForm key={id || 'new'} categories={data.categories} product={data.product} />;
}

function ProductForm({ categories, product }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isEdit = Boolean(product);

  const [values, setValues] = useState({
    name: product ? product.name : '',
    categoryId: product ? product.category_id : '',
    unit: product ? product.unit : 'kg',
    price: product ? Number(product.price_per_unit).toFixed(2) : '',
    description: product && product.description ? product.description : '',
    isListed: product ? product.is_listed : false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const found = validateProduct(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const payload = toProductPayload(values);
      if (isEdit) {
        await updateMyProduct(product.id, payload);
      } else {
        await createProduct(profile.id, payload);
      }
      navigate('/farmer/products', {
        state: {
          flash: isEdit
            ? 'Product updated.'
            : 'Product added. Its stock starts at 0. Record a harvest to add stock.',
        },
      });
    } catch (err) {
      setFormError(friendlyDbError(err, 'save-product'));
      setSaving(false);
    }
  }

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Farmer</p>
        <h1 className="h1">{isEdit ? 'Edit product' : 'Add product'}</h1>
      </div>

      <form className="card card-form stack" onSubmit={handleSubmit} noValidate>
        {formError && <Alert kind="error">{formError}</Alert>}

        <FormField
          id="name"
          label="Product name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          maxLength={100}
          required
        />

        <FormField
          id="categoryId"
          label="Category"
          as="select"
          value={values.categoryId}
          onChange={handleChange}
          error={errors.categoryId}
          required
        >
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </FormField>

        <FormField
          id="unit"
          label="Unit of sale"
          as="select"
          value={values.unit}
          onChange={handleChange}
          error={errors.unit}
          hint={isEdit ? 'Change the unit only if you have not recorded harvests for this product yet.' : undefined}
          required
        >
          {PRODUCT_UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </FormField>

        <FormField
          id="price"
          label="Price per unit (₱)"
          type="text"
          inputMode="decimal"
          value={values.price}
          onChange={handleChange}
          error={errors.price}
          hint="For example 45.50. The price must be above zero."
          required
        />

        <FormField
          id="description"
          label="Description"
          as="textarea"
          rows={3}
          value={values.description}
          onChange={handleChange}
          error={errors.description}
          maxLength={500}
        />

        <label className="checkbox-row">
          <input type="checkbox" name="isListed" checked={values.isListed} onChange={handleChange} />
          <span>
            <strong>List this product in the marketplace</strong>
            <small>
              Customers can only see a listed product while it has stock. You can change this at any time.
            </small>
          </span>
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add product'}
          </button>
          <Link className="btn btn-ghost" to="/farmer/products">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
