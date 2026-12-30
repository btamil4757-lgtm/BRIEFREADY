import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from './Logo';
import './Navbar.css';

export default function Navbar({ variant = 'landing' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleTryIt = () => {
    setMenuOpen(false);
    navigate('/workspace');
  };

  const handleSectionNavigation = (event, sectionId) => {
    event.preventDefault();
    setMenuOpen(false);
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
    window.history.replaceState(null, '', `#${sectionId}`);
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
              <a
                href="#top"
                className="br-navbar__link is-active"
                onClick={(event) => {
                  event.preventDefault();
                  setMenuOpen(false);
                  navigate('/');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Home
              </a>
              <a
                href="#about"
                className="br-navbar__link"
                onClick={(event) => handleSectionNavigation(event, 'about')}
              >
                About
              </a>
              <a
                href="#features"
                className="br-navbar__link"
                onClick={(event) => handleSectionNavigation(event, 'features')}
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
          <nav className="br-navbar__center is-workspace" aria-label="Workspace Navigation">
            <span className="br-navbar__link is-active">Workspace</span>
          </nav>
        )}
      </div>
    </header>
  );
}
