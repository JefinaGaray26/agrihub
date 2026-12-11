import { useState } from 'react';
import { productInitial } from '../lib/marketplace.js';

// A product picture, or a simple placeholder with the first letter of the name.
// The placeholder is also used if the picture fails to load.
// "size" is "card" or "large" and only changes the style.
export default function ProductImage({ product, size = 'card' }) {
  const [failed, setFailed] = useState(false);
  const showImage = product.imageUrl && !failed;

  return (
    <div className={`product-media product-media-${size}`}>
      {showImage ? (
        <img src={product.imageUrl} alt={product.name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="product-placeholder" aria-hidden="true">
          {productInitial(product.name)}
        </span>
      )}
    </div>
  );
}
