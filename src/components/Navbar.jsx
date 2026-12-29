import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import './Navbar.css';

export default function Navbar({ variant = 'landing', isHistory = false, onHistory }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleTryIt = () => {
    setMenuOpen(false);
    navigate('/workspace');
  };

  return (
    <header className="br-navbar">
      <div className="br-navbar__inner">
        <div className="br-navbar__left">
          <Logo />
        </div>

        {variant === 'landing' ? (
          <>
            <nav
              className={`br-navbar__center ${menuOpen ? 'is-open' : ''}`}
              aria-label="Primary Navigation"
            >
              <Link
                to="/"
                className="br-navbar__link is-active"
                onClick={() => setMenuOpen(false)}
              >
                Home
              </Link>
              <a
                href="#about"
                className="br-navbar__link"
                onClick={(e) => {
                  e.preventDefault();
                  setMenuOpen(false);
                }}
              >
                About
              </a>
              <a
                href="#features"
                className="br-navbar__link"
                onClick={(e) => {
                  e.preventDefault();
                  setMenuOpen(false);
                }}
              >
                Features
              </a>
            </nav>

            <div className="br-navbar__right">
              <button
                type="button"
                className="br-btn br-btn--marigold"
                onClick={handleTryIt}
              >
                Try It
              </button>
              <button
                type="button"
                className="br-navbar__toggle"
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span />
                <span />
                <span />
              </button>
            </div>
          </>
        ) : (
          <>
            <nav className="br-navbar__center is-workspace" aria-label="Workspace Navigation">
              <span className="br-navbar__link is-active">Workspace</span>
            </nav>

            <div className="br-navbar__right">
              <button
                type="button"
                className="br-btn br-btn--history"
                title={isHistory ? 'Return to workspace' : 'Open project history'}
                onClick={onHistory}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M12 7v5l4 2" />
                </svg>
                <span>{isHistory ? 'Workspace' : 'History'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
