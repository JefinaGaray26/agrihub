
import { createContext, useContext, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  getSavedThemeIndex,
  LAMP_THEMES,
  saveTheme,
} from './lampThemes.js';

export const LampSceneContext = createContext(null);

export function useLampScene() {
  const context = useContext(LampSceneContext);

  if (!context) {
    throw new Error('useLampScene must be used inside LampScene');
  }

  return context;
}

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const PARTICLES = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${5 + ((index * 37) % 90)}%`,
  top: `${5 + ((index * 29) % 88)}%`,
  delay: `${(index % 7) * -0.7}s`,
  duration: `${4 + (index % 5)}s`,
}));

function FarmerCatArtwork() {
  return (
    <svg
      className="farmer-cat-art"
      viewBox="0 0 440 500"
      role="img"
      aria-labelledby="farmer-cat-title farmer-cat-description"
    >
      <title id="farmer-cat-title">AGRIHUB Guardian of Harvest</title>
      <desc id="farmer-cat-description">
        An orange farmer cat holding a basket filled with fresh fruits and vegetables.
      </desc>

      <defs>
        <linearGradient id="cat-fur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffc77d" />
          <stop offset="48%" stopColor="#e98b42" />
          <stop offset="100%" stopColor="#a94e2d" />
        </linearGradient>

        <linearGradient id="cat-face" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffdb9e" />
          <stop offset="100%" stopColor="#e99456" />
        </linearGradient>

        <linearGradient id="cat-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8f2947" />
          <stop offset="55%" stopColor="#54162e" />
          <stop offset="100%" stopColor="#300c20" />
        </linearGradient>

        <linearGradient id="cat-basket" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#dca45f" />
          <stop offset="100%" stopColor="#80502d" />
        </linearGradient>

        <linearGradient id="cat-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe7a1" />
          <stop offset="100%" stopColor="#c58a45" />
        </linearGradient>

        <radialGradient id="cat-cheek">
          <stop offset="0%" stopColor="#f28a78" stopOpacity=".65" />
          <stop offset="100%" stopColor="#f28a78" stopOpacity="0" />
        </radialGradient>

        <filter id="cat-shadow" x="-40%" y="-30%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" />
        </filter>

        <filter id="cat-glow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <ellipse
        cx="220"
        cy="460"
        rx="112"
        ry="18"
        fill="#000"
        opacity=".38"
        filter="url(#cat-shadow)"
      />

      <g className="farmer-cat-tail">
        <path
          d="M285 342 C365 355 365 265 326 260 C301 258 302 292 323 294"
          fill="none"
          stroke="#a95432"
          strokeWidth="34"
          strokeLinecap="round"
        />
        <path
          d="M285 342 C365 355 365 265 326 260"
          fill="none"
          stroke="url(#cat-fur)"
          strokeWidth="27"
          strokeLinecap="round"
        />
        <path
          d="M337 270 Q350 280 340 292"
          fill="none"
          stroke="#b85f35"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      <path
        d="M126 326 Q135 270 184 258 L254 258 Q306 274 315 342 L299 426 Q220 453 141 426 Z"
        fill="url(#cat-fur)"
      />

      <path
        d="M147 323 Q167 291 211 291 Q269 289 296 326 L307 432 Q220 460 133 432 Z"
        fill="url(#cat-coat)"
        stroke="#b95b69"
        strokeWidth="3"
      />

      <path
        d="M171 301 L184 350 L220 369 L255 350 L271 301"
        fill="none"
        stroke="#d28b58"
        strokeWidth="13"
        strokeLinecap="round"
      />

      <path
        d="M184 350 L183 414 M255 350 L258 414"
        fill="none"
        stroke="#c58a45"
        strokeWidth="9"
        strokeLinecap="round"
      />

      <path
        d="M205 375 L220 386 L235 375 L231 404 L220 413 L209 404 Z"
        fill="url(#cat-gold)"
        stroke="#f8d99a"
        strokeWidth="2"
      />

      <path
        d="M220 385 C210 370 195 380 220 400 C245 380 230 370 220 385Z"
        fill="#5b8b50"
      />

      <path d="M154 410 Q145 444 158 457 Q178 466 196 452 L197 426Z" fill="#a95432" />
      <path d="M244 426 L244 451 Q260 466 280 455 Q292 444 277 411Z" fill="#a95432" />
      <ellipse cx="172" cy="455" rx="23" ry="12" fill="#f4c18c" />
      <ellipse cx="267" cy="455" rx="23" ry="12" fill="#f4c18c" />

      <g className="farmer-cat-ears">
        <path
          d="M126 116 L112 32 Q111 17 126 27 L183 76 Z"
          fill="url(#cat-fur)"
          stroke="#b86a3c"
          strokeWidth="4"
        />
        <path d="M132 89 L125 49 L160 79 Z" fill="#c86a70" />

        <path
          d="M255 77 L315 27 Q329 18 328 35 L314 120 Z"
          fill="url(#cat-fur)"
          stroke="#b86a3c"
          strokeWidth="4"
        />
        <path d="M279 80 L314 48 L307 91 Z" fill="#c86a70" />
      </g>

      <path
        d="M112 137 Q116 67 219 66 Q324 66 329 153 Q338 242 276 286 Q220 322 163 286 Q100 246 112 137Z"
        fill="url(#cat-fur)"
        stroke="#a85b36"
        strokeWidth="4"
      />

      <path
        d="M190 83 Q204 111 195 129 M220 76 Q230 104 219 122 M247 83 Q242 105 248 126"
        fill="none"
        stroke="#b66b39"
        strokeWidth="9"
        strokeLinecap="round"
        opacity=".65"
      />

      <path
        d="M139 180 Q141 123 219 123 Q297 123 302 183 Q300 254 222 273 Q143 256 139 180Z"
        fill="url(#cat-face)"
      />

      <g className="farmer-cat-eyes">
        <ellipse cx="179" cy="177" rx="17" ry="23" fill="#49301f" />
        <ellipse cx="259" cy="177" rx="17" ry="23" fill="#49301f" />
        <ellipse cx="180" cy="177" rx="10" ry="16" fill="#a8bd62" />
        <ellipse cx="259" cy="177" rx="10" ry="16" fill="#a8bd62" />
        <ellipse cx="181" cy="179" rx="4" ry="11" fill="#24130e" />
        <ellipse cx="260" cy="179" rx="4" ry="11" fill="#24130e" />
        <circle cx="184" cy="169" r="4" fill="#fff" />
        <circle cx="263" cy="169" r="4" fill="#fff" />
      </g>

      <ellipse cx="157" cy="218" rx="30" ry="20" fill="url(#cat-cheek)" />
      <ellipse cx="282" cy="218" rx="30" ry="20" fill="url(#cat-cheek)" />

      <ellipse cx="199" cy="226" rx="29" ry="22" fill="#ffe2bb" />
      <ellipse cx="239" cy="226" rx="29" ry="22" fill="#ffe2bb" />

      <path
        d="M211 211 Q220 202 229 211 Q227 223 220 224 Q213 222 211 211Z"
        fill="#a94f57"
      />

      <path
        d="M220 224 Q220 240 205 240 M220 224 Q220 240 235 240"
        fill="none"
        stroke="#714037"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <g fill="none" stroke="#fce3c6" strokeWidth="2" strokeLinecap="round" opacity=".9">
        <path d="M174 225 L128 217 M175 235 L132 240 M264 225 L310 217 M263 235 L307 240" />
      </g>

      <g className="farmer-cat-hat">
        <path
          d="M148 91 Q152 38 220 35 Q286 37 292 91 Q220 106 148 91Z"
          fill="#70203a"
          stroke="#c58a45"
          strokeWidth="4"
        />
        <path
          d="M119 94 Q219 77 321 95 Q324 108 219 113 Q116 108 119 94Z"
          fill="#451326"
          stroke="#d6a05c"
          strokeWidth="4"
        />
        <path
          d="M206 52 Q220 37 234 52 Q220 68 206 52Z"
          fill="#b4bd70"
          stroke="#e3d28c"
          strokeWidth="2"
        />
      </g>

      <path
        d="M120 343 Q220 239 321 343"
        fill="none"
        stroke="#c58a45"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M126 343 Q220 259 315 343"
        fill="none"
        stroke="#f0c17a"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <path
        d="M116 337 Q220 360 324 337 L300 437 Q220 458 140 437 Z"
        fill="url(#cat-basket)"
        stroke="#edbd7b"
        strokeWidth="4"
      />

      <path
        d="M129 366 Q220 387 311 366 M135 391 Q220 411 305 391 M141 416 Q220 434 299 416"
        fill="none"
        stroke="#f0c17a"
        strokeWidth="5"
        opacity=".85"
      />

      <path
        d="M159 351 L155 429 M190 356 L189 441 M220 359 L220 447 M250 356 L251 441 M282 351 L286 429"
        fill="none"
        stroke="#70452b"
        strokeWidth="3"
        opacity=".65"
      />

      <g className="farmer-cat-harvest">
        <path d="M139 332 Q127 296 154 287 Q183 284 184 316 Q178 344 151 345Z" fill="#eab34d" />
        <path d="M155 294 Q159 277 172 279" fill="none" stroke="#6c8b46" strokeWidth="4" />
        <path d="M163 293 Q178 280 185 291 Q176 304 163 293Z" fill="#6d9b53" />

        <circle cx="206" cy="321" r="27" fill="#d84b4d" />
        <path d="M206 293 L199 302 L187 300 L197 311 L192 317 L206 310 L220 317 L216 305 L225 299 L212 301Z" fill="#648b4d" />

        <path d="M242 327 Q240 300 267 289 Q294 279 299 301 Q303 323 273 342 Q250 351 242 327Z" fill="#633c7b" />
        <path d="M263 294 Q255 283 247 286 L253 300 L266 302Z" fill="#6c9a4f" />

        <path d="M178 341 Q189 325 201 336 L189 375 Q181 379 178 341Z" fill="#f18b3f" />
        <path d="M187 333 Q178 319 182 310 Q193 319 191 332 M191 333 Q201 317 210 318 Q205 332 194 337" fill="#67964b" />

        <path d="M275 345 Q263 321 281 310 Q299 309 302 338 Q299 363 282 361Z" fill="#f1c957" />
        <path d="M278 316 Q262 320 264 343 Q275 338 281 328 M295 317 Q310 332 301 349 Q290 340 290 329" fill="#67934a" />
        <path d="M282 318 L287 353 M292 320 L294 348" stroke="#d99e35" strokeWidth="2" fill="none" />

        <path d="M215 304 Q225 279 249 280 Q241 302 220 315 Q210 317 215 304Z" fill="#f5d16b" />
        <path d="M218 304 Q233 302 243 284" fill="none" stroke="#fff0a1" strokeWidth="3" />

        <path d="M119 332 Q97 308 111 286 Q131 295 127 321 Q137 288 151 287 Q160 311 134 333Z" fill="#5c9453" />
        <path d="M297 328 Q308 296 327 293 Q335 319 307 340 Q325 313 341 318 Q342 342 311 350Z" fill="#6a9b53" />
      </g>

      <g className="farmer-cat-paws">
        <ellipse cx="123" cy="340" rx="26" ry="20" fill="#f5c28b" stroke="#a85b36" strokeWidth="3" />
        <ellipse cx="317" cy="340" rx="26" ry="20" fill="#f5c28b" stroke="#a85b36" strokeWidth="3" />
        <path d="M112 339 Q121 345 129 339 M306 339 Q315 345 324 339" fill="none" stroke="#b87552" strokeWidth="2" />
      </g>

      <g className="farmer-cat-emblem">
        <path
          d="M220 388 Q197 370 205 359 Q220 362 220 388 Q239 365 246 374 Q244 390 220 398Z"
          fill="url(#cat-gold)"
          stroke="#fff0bc"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}


export default function LampScene({
  children,
  registerContent = null,
  initialPanel = 'login',
}) {
  const [themeIndex, setThemeIndex] = useState(() =>
    getSavedThemeIndex(getBrowserStorage())
  );

 const [isOn, setIsOn] = useState(
  () => location.state?.openLogin === true || true
);
const [activePanel, setActivePanel] = useState(initialPanel);

  const theme = LAMP_THEMES[themeIndex];
  const loginActive = activePanel === 'login';
  const registerActive = activePanel === 'register';

  function activateCat() {
    setActivePanel('login');
    setIsOn(true);
  }

  function showLogin() {
    setActivePanel('login');
    setIsOn(true);
  }

  function showRegister() {
    if (!registerContent) return;
    setActivePanel('register');
    setIsOn(true);
  }

  function selectAura(index) {
    setThemeIndex(index);
    saveTheme(index, getBrowserStorage());
  }

  const contextValue = {
    activePanel,
    showLogin,
    showRegister,
  };

  return (
    <LampSceneContext.Provider value={contextValue}>
      <main
        className={`lamp-login harvest-scene ${
          isOn ? 'is-on' : ''
        } ${registerActive ? 'register-active' : 'login-active'}`}
        style={{
          '--lamp-color': theme.color,
          '--lamp-glow': theme.glow,
        }}
      >
        <div className="lamp-background" aria-hidden="true" />
        <div className="lamp-particle-field" aria-hidden="true">
          {PARTICLES.map((particle, index) => (
            <span
              className="lamp-particle"
              key={index}
              style={particle}
            />
          ))}
        </div>

        <header className="lamp-header">
          <Link to="/" className="lamp-brand">
            AGRIHUB
          </Link>
        </header>

        <section className="harvest-stage">
          <button
            type="button"
            className="farmer-cat-trigger"
            onClick={activateCat}
            aria-label="Open AGRIHUB login"
          >
            <FarmerCatArtwork />
          </button>

         
<div className="lamp-aura-selector" aria-label="Choose aura theme">
  {LAMP_THEMES.map((aura, index) => (
    <button
      type="button"
      key={aura.id}
      className={`lamp-aura-button ${
        themeIndex === index ? 'selected' : ''
      }`}
      onClick={() => selectAura(index)}
      aria-label={`Select ${aura.label} theme`}
      aria-pressed={themeIndex === index}
      style={{
        '--aura-color': aura.color,
        '--aura-glow': aura.glow,
      }}
    />
  ))}
</div>

          <div className="lamp-energy-core" aria-hidden="true" />
        </section>

        <section
          className={`lamp-login-panel harvest-login-panel ${
            isOn ? 'panel-visible' : ''
          }`}
          aria-label="AGRIHUB account access"
          aria-hidden={!isOn}
        >
          <div className="auth-panel-content">
            <div
              className={`auth-panel auth-panel-login ${
                loginActive ? 'active' : ''
              }`}
              aria-hidden={!loginActive || !isOn}
              inert={!loginActive || !isOn}
            >
              {children}
            </div>

            {registerContent && (
              <div
                className={`auth-panel auth-panel-register ${
                  registerActive ? 'active' : ''
                }`}
                aria-hidden={!registerActive || !isOn}
                inert={!registerActive || !isOn}
              >
                {registerContent}
              </div>
            )}
          </div>
        </section>
      </main>
    </LampSceneContext.Provider>
  );
}
