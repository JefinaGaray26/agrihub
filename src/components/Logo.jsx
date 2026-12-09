export default function Logo({ light = false }) {
  return (
    <span className={light ? 'logo logo-light' : 'logo'}>
      <svg className="logo-mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path d="M16 26V14" stroke="#faf6ec" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 16c0-4.4 3.2-7 8.5-7 0 4.4-3.2 7-8.5 7z" fill="#d9a030" />
        <path d="M16 19.5c0-3.4-2.4-5.3-6.8-5.3 0 3.4 2.4 5.3 6.8 5.3z" fill="#faf6ec" />
      </svg>
      <span className="logo-word">
        AGRI<strong>HUB</strong>
      </span>
    </span>
  );
}
