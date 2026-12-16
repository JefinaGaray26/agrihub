
import { useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import { friendlyDbError } from '../../lib/dbErrors.js';
import {
  createProductsBulk,
  listMyProducts,
} from '../../lib/farmerData.js';
import './bulk-product-form.css';

const CATEGORY_IDS = {
  fruits: '9477d32c-878c-491c-aabf-d6cc6fd6b97e',
  grains: 'b4e2997e-fb19-470a-8e8d-7c4afb8a5a63',
  spices: '6c30c52b-c247-4768-af4b-1900211e27be',
  legumes: '8e9d7198-8bae-4c7c-b5ab-93e570fc76ce',
  roots: '18add9d2-6149-44a5-a7bf-be1bf71c1dff',
  vegetables: 'b816c947-9500-4bd4-82c1-7270ad3a0462',
};

const REGULAR_FARMER_PRODUCTS = [
  { name: 'Red Onion', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 110, description: 'Fresh red onions for cooking and food preparation.', is_listed: true },
  { name: 'Fresh Garlic', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 160, description: 'Locally harvested fresh garlic.', is_listed: true },
  { name: 'Red Chili Pepper', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 140, description: 'Fresh red chili peppers with a spicy flavor.', is_listed: true },
  { name: 'Lettuce', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 100, description: 'Fresh leafy lettuce for salads and meals.', is_listed: true },
  { name: 'Radish', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 55, description: 'Freshly harvested white radish.', is_listed: true },
  { name: 'Sayote', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 40, description: 'Fresh sayote suitable for everyday cooking.', is_listed: true },
  { name: 'Kangkong', category_id: CATEGORY_IDS.vegetables, unit: 'bundle', price_per_unit: 25, description: 'Fresh water spinach harvested from local farms.', is_listed: true },
  { name: 'Malunggay Leaves', category_id: CATEGORY_IDS.vegetables, unit: 'bundle', price_per_unit: 30, description: 'Fresh malunggay leaves for nutritious meals.', is_listed: true },
  { name: 'Cauliflower', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 120, description: 'Fresh cauliflower for cooking and salads.', is_listed: true },
  { name: 'Broccoli', category_id: CATEGORY_IDS.vegetables, unit: 'kg', price_per_unit: 150, description: 'Fresh green broccoli florets.', is_listed: true },

  { name: 'Carabao Mango', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 100, description: 'Fresh and sweet Carabao mangoes.', is_listed: true },
  { name: 'Fresh Durian', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 150, description: 'Locally harvested ripe durian.', is_listed: true },
  { name: 'Rambutan', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 90, description: 'Fresh seasonal rambutan fruits.', is_listed: true },
  { name: 'Lanzones', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 100, description: 'Sweet and fresh locally grown lanzones.', is_listed: true },
  { name: 'Avocado', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 100, description: 'Fresh avocado fruits harvested from local farms.', is_listed: true },
  { name: 'Pomelo', category_id: CATEGORY_IDS.fruits, unit: 'piece', price_per_unit: 100, description: 'Fresh pomelo fruit with a refreshing taste.', is_listed: true },
  { name: 'Guyabano', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 80, description: 'Freshly harvested guyabano fruits.', is_listed: true },
  { name: 'Jackfruit', category_id: CATEGORY_IDS.fruits, unit: 'kg', price_per_unit: 60, description: 'Fresh ripe jackfruit from local farms.', is_listed: true },

  { name: 'Purple Yam (Ube)', category_id: CATEGORY_IDS.roots, unit: 'kg', price_per_unit: 80, description: 'Fresh purple yam suitable for cooking and desserts.', is_listed: true },
  { name: 'Arrowroot', category_id: CATEGORY_IDS.roots, unit: 'kg', price_per_unit: 70, description: 'Fresh arrowroot harvested from local farms.', is_listed: true },

  { name: 'Well-Milled Rice', category_id: CATEGORY_IDS.grains, unit: 'kg', price_per_unit: 60, description: 'Clean and quality well-milled rice.', is_listed: true },
  { name: 'Brown Rice', category_id: CATEGORY_IDS.grains, unit: 'kg', price_per_unit: 75, description: 'Quality brown rice for everyday meals.', is_listed: true },
  { name: 'Dried Yellow Corn', category_id: CATEGORY_IDS.grains, unit: 'kg', price_per_unit: 35, description: 'Clean dried yellow corn grains.', is_listed: true },

  { name: 'Soybeans', category_id: CATEGORY_IDS.legumes, unit: 'kg', price_per_unit: 95, description: 'Clean and dried soybeans.', is_listed: true },
  { name: 'Red Kidney Beans', category_id: CATEGORY_IDS.legumes, unit: 'kg', price_per_unit: 130, description: 'Quality dried red kidney beans.', is_listed: true },
];

export default function BulkProductForm({ categories, onClose, onSaved }) {
  const { profile } = useAuth();

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const categoryNames = new Set(
    (categories || []).map((category) => category.name),
  );

  const missingCategories = [
    'Fruits',
    'Grains and Cereals',
    'Herbs and Spices',
    'Legumes',
    'Root Crops',
    'Vegetables',
  ].filter((name) => !categoryNames.has(name));

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!profile?.id || profile.role !== 'farmer') {
      setFormError('A valid logged-in farmer account is required.');
      return;
    }

    if (missingCategories.length > 0) {
      setFormError(
        `Missing categories: ${missingCategories.join(', ')}. Please check your categories.`,
      );
      return;
    }

    if (!confirmed) {
      setFormError('Please confirm that you want to add these 25 products.');
      return;
    }

    setSaving(true);

    try {
      const existingProducts = await listMyProducts();
      const existingNames = new Set(
        existingProducts.map((product) => product.name.trim().toLowerCase()),
      );

      const duplicates = REGULAR_FARMER_PRODUCTS.filter((product) =>
        existingNames.has(product.name.toLowerCase()),
      );

      if (duplicates.length > 0) {
        throw new Error(
          `These products already exist in your account: ${duplicates.map((product) => product.name).join(', ')}. No products were inserted.`,
        );
      }

      const result = await createProductsBulk(
        profile.id,
        REGULAR_FARMER_PRODUCTS,
      );

      if (!result || result.length !== REGULAR_FARMER_PRODUCTS.length) {
        throw new Error('The database did not confirm all 25 product records.');
      }

      if (onSaved) onSaved(result.length);
      onClose();
    } catch (error) {
      setFormError(friendlyDbError(error, 'save-product'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="bulk-product-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        className="bulk-product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-product-title"
      >
        <header className="bulk-product-header">
          <div>
            <span className="bulk-product-eyebrow">REGULAR FARMER</span>
            <h2 id="bulk-product-title">Add 25 Agricultural Products</h2>
            <p>Review the prepared products before inserting them into your catalog.</p>
          </div>

          <button
            type="button"
            className="bulk-product-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        {formError && <Alert kind="error">{formError}</Alert>}

        <div className="bulk-product-rows">
          {REGULAR_FARMER_PRODUCTS.map((product, index) => {
            const category = (categories || []).find(
              (item) => item.id === product.category_id,
            );

            return (
              <article className="bulk-product-row" key={product.name}>
                <div className="bulk-product-row-heading">
                  <strong>{index + 1}. {product.name}</strong>
                </div>

                <div className="bulk-product-fields">
                  <span>Category: {category?.name || 'Unknown'}</span>
                  <span>Price: ₱{product.price_per_unit} / {product.unit}</span>
                  <span>Marketplace: Listed</span>
                </div>
              </article>
            );
          })}
        </div>

        <form onSubmit={handleSubmit}>
          <label className="bulk-product-listing">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              disabled={saving}
            />
            I confirm that these 25 products are new and should be added to my Regular Farmer account.
          </label>

          <footer className="bulk-product-actions">
            <button
              type="button"
              className="bulk-product-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bulk-product-save"
              disabled={saving || !confirmed || missingCategories.length > 0}
            >
              {saving ? 'Adding products…' : 'Confirm and add 25 products'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
