
import { useState } from 'react';
import { productInitial } from '../lib/marketplace.js';
import './product-image.css';

export default function ProductImage({ product, size = 'card' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const imageUrl = product?.imageUrl;
  const productName = product?.name || 'Agricultural product';
  const showImage = Boolean(imageUrl) && !failed;

  return (
    <div
      className={[
        'agri-product-media',
        `agri-product-media-${size}`,
        loaded ? 'is-loaded' : '',
        failed || !imageUrl ? 'has-placeholder' : '',
      ].filter(Boolean).join(' ')}
      role="img"
      aria-label={`Product image: ${productName}`}
    >
      {showImage ? (
        <>
          {!loaded && (
            <div className="agri-image-loading" aria-hidden="true">
              <span className="agri-image-loader" />
              <span className="agri-image-loading-text">
                Loading image...
              </span>
            </div>
          )}

          <img
            src={imageUrl}
            alt=""
            loading={size === 'large' ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => {
              setFailed(true);
              setLoaded(false);
            }}
          />
        </>
      ) : (
        <div className="agri-product-placeholder" aria-hidden="true">
          <span className="agri-placeholder-icon">🌱</span>

          <span className="agri-placeholder-letter">
            {productInitial(productName)}
          </span>

          <span className="agri-placeholder-label">
            Product Image
          </span>
        </div>
      )}
    </div>
  );
}
