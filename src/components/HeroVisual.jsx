import './HeroVisual.css';

export default function HeroVisual() {
  return (
    <div className="br-hero-visual">
      <div className="br-hero-visual__canvas">
        <svg
          className="br-hero-visual__ribbon"
          viewBox="0 0 540 460"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="aubergineFace" x1="70" y1="80" x2="470" y2="390" gradientUnits="userSpaceOnUse">
              <stop stopColor="#74416B" />
              <stop offset=".28" stopColor="#3A0F34" />
              <stop offset=".68" stopColor="#2B0927" />
              <stop offset="1" stopColor="#7A4A70" />
            </linearGradient>
            <linearGradient id="aubergineEdge" x1="190" y1="30" x2="380" y2="420" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E5DEE8" />
              <stop offset=".16" stopColor="#5E3457" />
              <stop offset=".55" stopColor="#21071E" />
              <stop offset="1" stopColor="#9A7D96" />
            </linearGradient>
            <linearGradient id="goldFace" x1="90" y1="360" x2="480" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="#B77A00" />
              <stop offset=".32" stopColor="#EAAA00" />
              <stop offset=".72" stopColor="#F2C65A" />
              <stop offset="1" stopColor="#C48A00" />
            </linearGradient>
            <radialGradient id="silverGlow">
              <stop stopColor="#FFFFFF" stopOpacity=".95" />
              <stop offset=".55" stopColor="#DDE3E8" stopOpacity=".8" />
              <stop offset="1" stopColor="#DDE3E8" stopOpacity="0" />
            </radialGradient>
            <filter id="ribbonShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#3A0F34" floodOpacity=".16" />
            </filter>
          </defs>
          <circle cx="292" cy="228" r="210" fill="url(#silverGlow)" />
          <g filter="url(#ribbonShadow)">
            <path d="M38 267C83 208 130 163 190 139C267 107 340 124 409 75C436 56 465 58 488 78C454 102 431 130 405 159C350 221 291 260 225 266C150 273 90 310 38 267Z" fill="url(#aubergineEdge)" />
            <path d="M38 267C90 310 150 273 225 266C291 260 350 221 405 159C431 130 454 102 488 78C504 94 503 119 483 145C438 205 391 267 330 313C266 362 189 394 112 371C69 358 44 320 38 267Z" fill="url(#aubergineFace)" />
            <path d="M112 371C189 394 266 362 330 313C391 267 438 205 483 145C502 157 514 181 509 204C485 260 430 316 366 354C290 400 207 427 145 420C126 418 116 399 112 371Z" fill="#20051D" opacity=".78" />
            <path d="M76 333C128 278 183 247 238 260C304 276 350 328 419 321C450 318 478 299 501 273C492 302 472 329 440 348C384 382 328 366 277 346C219 324 160 357 104 371C83 377 68 358 76 333Z" fill="url(#goldFace)" />
            <path d="M104 371C160 357 219 324 277 346C328 366 384 382 440 348C472 329 492 302 501 273C516 291 513 317 498 336C468 375 423 403 377 406C295 412 235 377 176 397C145 407 117 397 104 371Z" fill="#DDA300" />
            <path d="M153 96C202 62 266 54 319 70C272 79 238 98 210 125C179 155 164 194 142 225C106 246 76 248 48 231C82 180 108 124 153 96Z" fill="#DDE3E8" opacity=".62" />
            <path d="M210 125C238 98 272 79 319 70C353 80 384 100 406 125C355 118 316 135 284 165C251 196 229 238 213 272C184 278 157 275 142 256C161 219 179 160 210 125Z" fill="#A28AA1" opacity=".34" />
          </g>
        </svg>

        {/* Floating Card 1: Client Message */}
        <div className="br-float-card br-float-card--message">
          <div className="br-float-card__badge br-float-card__badge--silver">
            <span className="br-dot br-dot--aubergine" />
            <span>Client Message</span>
          </div>
          <p className="br-float-card__line">“Need a redesign before Q3, mobile-first, maybe a portal…”</p>
        </div>

        {/* Floating Card 2: AI Analysis */}
        <div className="br-float-card br-float-card--analysis">
          <div className="br-float-card__badge br-float-card__badge--marigold">
            <span className="br-dot br-dot--marigold" />
            <span>AI Analysis</span>
          </div>
          <div className="br-float-card__metrics">
            <span>4 requirements found</span>
            <span className="br-float-card__gap">2 gaps surfaced</span>
          </div>
        </div>

        {/* Floating Card 3: Project Brief */}
        <div className="br-float-card br-float-card--brief">
          <div className="br-float-card__badge br-float-card__badge--aubergine">
            <span className="br-dot br-dot--marigold" />
            <span>Project Brief</span>
          </div>
          <div className="br-float-card__rows">
            <span className="br-mini-bar br-mini-bar--long" />
            <span className="br-mini-bar br-mini-bar--med" />
          </div>
        </div>
      </div>
    </div>
  );
}
