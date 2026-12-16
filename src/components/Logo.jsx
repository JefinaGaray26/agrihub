
export default function Logo({ light = false }) {
  return (
    <span className={light ? 'logo logo-light' : 'logo'}>
      <svg
        className="logo-mark"
        viewBox="0 0 32 32"
        width="32"
        height="32"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="agri-logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C94B59" />
            <stop offset="100%" stopColor="#741526" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#agri-logo-gradient)" />
        <path
          d="M16 26V14"
          stroke="#FFF1E8"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M16 16c0-4.4 3.2-7 8.5-7 0 4.4-3.2 7-8.5 7z"
          fill="#F2C18B"
        />
        <path
          d="M16 19.5c0-3.4-2.4-5.3-6.8-5.3 0 3.4 2.4 5.3 6.8 5.3z"
          fill="#FFF1E8"
        />
      </svg>

      <span className="logo-word">
        AGRI<strong>HUB</strong>
      </span>
    </span>
  );
}
