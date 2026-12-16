
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import {
  createProduct,
  getMyProduct,
  listCategories,
  updateMyProduct,
  uploadProductImage,
} from '../../lib/farmerData.js';
import { PRODUCT_UNITS, toProductPayload, validateProduct } from '../../lib/validators.js';
import { useLoad } from '../../lib/useLoad.js';
import './product-form-page.css';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Existing route support: /farmer/products/new and /farmer/products/:id/edit
export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { data, loading, error, reload } = useLoad(async () => {
    const [categories, product] = await Promise.all([
      listCategories(),
      isEdit ? getMyProduct(id) : null,
    ]);
    return { categories, product };
  }, [id]);

  const backLink = (
    <Link className="product-form-back" to="/farmer/products">
      <span aria-hidden="true">←</span> Back to my products
    </Link>
  );

  if (loading && !data) {
    return (
      <div className="product-form-state">
        <InlineLoader label="Loading product form…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="product-form-state">
        <Alert kind="error">{error}</Alert>
        <button type="button" className="product-form-secondary" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  if (isEdit && !data.product) {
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

  return (
    <ProductForm
      key={id || 'new'}
      categories={data.categories}
      product={data.product}
    />
  );
}

// Reusable modal form for the Products page.
export function ProductFormModal({ categories, product, onClose, onSaved }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!categories || categories.length === 0) {
    return (
      <div
        className="product-modal-overlay"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          className="product-modal-card product-modal-small"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="product-modal-header">
            <div>
              <span className="product-form-eyebrow">FARMER WORKSPACE</span>
              <h2 id="product-modal-title">No categories available</h2>
            </div>
            <button
              type="button"
              className="product-modal-close"
              onClick={onClose}
              aria-label="Close modal"
            >
              ×
            </button>
          </div>
          <p className="product-modal-empty-text">
            Products need a category. Please ask an administrator to add categories first.
          </p>
          <button type="button" className="product-form-cancel" onClick={onClose}>
            Close
          </button>
        </section>
      </div>
    );
  }

  return (
    <div
      className="product-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="product-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <div className="product-modal-header">
          <div>
            <span className="product-form-eyebrow">
              <span className="product-form-eyebrow-dot" />
              FARMER WORKSPACE
            </span>
            <h2 id="product-modal-title">
              {product ? 'Edit product' : 'Add a new product'}
            </h2>
            <p>
              {product
                ? 'Update your product information and availability.'
                : 'Enter the details of the product you want to add.'}
            </p>
          </div>

          <button
            type="button"
            className="product-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <ProductForm
          key={product ? product.id : 'new-modal-product'}
          categories={categories}
          product={product}
          onCancel={onClose}
          onSuccess={onSaved}
        />
      </section>
    </div>
  );
}

function ProductForm({ categories, product, onCancel, onSuccess }) {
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

  const [selectedImage, setSelectedImage] = useState(null);
  const [imageError, setImageError] = useState('');
  // A temporary preview URL exists only while an image is selected; it is released
  // when the selection changes or the page closes.
  const objectUrl = useMemo(
    () => (selectedImage ? URL.createObjectURL(selectedImage) : null),
    [selectedImage],
  );
  useEffect(() => {
    if (!objectUrl) {
      return undefined;
    }
    return () => URL.revokeObjectURL(objectUrl);
  }, [objectUrl]);
  const previewUrl = objectUrl || product?.image_url || '';

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError('');
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    setImageError('');
    setFormError('');

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setSelectedImage(null);
      setImageError('Only JPG, PNG, and WebP images are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setSelectedImage(null);
      setImageError('Image must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setSelectedImage(file);
  }

  function removeSelectedImage() {
    setSelectedImage(null);
    setImageError('');

    const input = document.getElementById('productImage');
    if (input) input.value = '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const found = validateProduct(values);
    setErrors(found);

    if (Object.keys(found).length > 0) return;
    if (imageError) return;

    if (!isEdit && !profile?.id) {
      setFormError('Your farmer account could not be identified. Please sign in again.');
      return;
    }

    setSaving(true);

    try {
      let imageUrl = product?.image_url || null;

      if (selectedImage) {
        imageUrl = await uploadProductImage(profile.id, selectedImage);
      }

      const payload = {
        ...toProductPayload(values),
        image_url: imageUrl,
      };

      if (isEdit) {
        await updateMyProduct(product.id, payload);
      } else {
        await createProduct(profile.id, payload);
      }

      if (onSuccess) {
        onSuccess({
          isEdit,
          name: values.name,
        });
      } else {
        navigate('/farmer/products', {
          state: {
            flash: isEdit
              ? 'Product updated.'
              : 'Product added. Its stock starts at 0. Record a harvest to add stock.',
          },
        });
      }
    } catch (err) {
      setFormError(friendlyDbError(err, 'save-product'));
      setSaving(false);
    }
  }

  return (
    <form className="product-form-layout product-modal-form" onSubmit={handleSubmit} noValidate>
      <section className="product-form-main-card">
        <div className="product-form-section-heading">
          <div>
            <span className="product-form-section-number">01</span>
            <h2>Product information</h2>
            <p>Provide the basic details of your agricultural product.</p>
          </div>
        </div>

        {formError && (
          <div className="product-form-error">
            <Alert kind="error">{formError}</Alert>
          </div>
        )}

        <div className="product-form-fields">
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
            label="Product category"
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

          <div className="product-form-two-columns">
            <FormField
              id="unit"
              label="Unit of sale"
              as="select"
              value={values.unit}
              onChange={handleChange}
              error={errors.unit}
              hint={
                isEdit
                  ? 'Change only if you have not recorded harvests for this product yet.'
                  : undefined
              }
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
              hint="Example: 45.50"
              required
            />
          </div>

          <FormField
            id="description"
            label="Product description"
            as="textarea"
            rows={3}
            value={values.description}
            onChange={handleChange}
            error={errors.description}
            maxLength={500}
          />
        </div>

        <section className="product-image-upload-section">
          <div className="product-image-heading">
            <div>
              <span className="product-form-section-number">02</span>
              <h3>Product image</h3>
              <p>Add a clear photo so customers can recognize your product.</p>
            </div>
            <span className="product-image-optional">OPTIONAL</span>
          </div>

          <label className="product-image-dropzone" htmlFor="productImage">
            {previewUrl ? (
              <img
                className="product-image-preview"
                src={previewUrl}
                alt="Product image preview"
              />
            ) : (
              <span className="product-image-placeholder">
                <span className="product-image-placeholder-icon" aria-hidden="true">📷</span>
                <strong>Choose a product photo</strong>
                <small>JPG, PNG or WebP · Maximum 5 MB</small>
              </span>
            )}
            <input
              id="productImage"
              className="product-image-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={saving}
            />
          </label>

          {imageError && (
            <p className="product-image-error" role="alert">{imageError}</p>
          )}

          {selectedImage && (
            <div className="product-image-selected-row">
              <span className="product-image-file-name">{selectedImage.name}</span>
              <button
                type="button"
                className="product-image-remove"
                onClick={removeSelectedImage}
                disabled={saving}
              >
                Remove selected image
              </button>
            </div>
          )}

          {!selectedImage && product?.image_url && (
            <p className="product-image-help">
              Your current image will be kept unless you choose a new one.
            </p>
          )}
        </section>
      </section>

      <aside className="product-form-side">
        <section className="product-form-listing-card">
          <div className="product-form-section-heading">
            <div>
              <span className="product-form-section-number">03</span>
              <h2>Marketplace listing</h2>
              <p>Choose whether customers can see this product.</p>
            </div>
          </div>

          <label className="product-form-listing-toggle">
            <input
              type="checkbox"
              name="isListed"
              checked={values.isListed}
              onChange={handleChange}
            />
            <span className="product-form-toggle-track" aria-hidden="true">
              <span />
            </span>
            <span className="product-form-toggle-copy">
              <strong>{values.isListed ? 'Product is listed' : 'Product is unlisted'}</strong>
              <small>
                {values.isListed
                  ? 'Your product is marked for marketplace listing.'
                  : 'Your product will not be listed in the marketplace.'}
              </small>
            </span>
          </label>

          <div className="product-form-info">
            <span aria-hidden="true">ⓘ</span>
            <p>
              Customers can only see a listed product while it has available stock.
              You can change this setting at any time.
            </p>
          </div>
        </section>

        {!isEdit && (
          <section className="product-form-stock-note">
            <span className="product-form-stock-icon" aria-hidden="true">🌾</span>
            <div>
              <strong>Stock reminder</strong>
              <p>
                Newly added products start with zero stock. Record a harvest to add
                available inventory.
              </p>
            </div>
          </section>
        )}

        <div className="product-form-actions">
          <button type="submit" className="product-form-submit" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add product'}
          </button>

          {onCancel ? (
            <button
              type="button"
              className="product-form-cancel"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          ) : (
            <Link className="product-form-cancel" to="/farmer/products">
              Cancel
            </Link>
          )}
        </div>
      </aside>
    </form>
  );
}
