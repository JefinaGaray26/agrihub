
import './page-hero.css';

export default function PageHero({
  eyebrow = 'AGRIHUB',
  title,
  description,
  image,
  imageAlt = '',
  children,
}) {
  return (
    <section
      className="page-hero"
      style={image ? { '--page-hero-image': `url("${image}")` } : undefined}
      aria-label={imageAlt || title}
    >
      <div className="page-hero-overlay" />

      <div className="page-hero-content">
        <span className="page-hero-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>

        {description && <p>{description}</p>}

        {children && (
          <div className="page-hero-actions">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
