import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import HeroVisual from '../components/HeroVisual';
import './LandingPage.css';

export default function LandingPage() {
  const navigate = useNavigate();

  const handleTryBriefReady = () => {
    navigate('/workspace');
  };

  return (
    <div id="top" className="br-landing">
      <Navbar variant="landing" />

      <main className="br-hero">
        <div className="br-hero__container">
          <section className="br-hero__content">
            <span className="br-hero__label">AI BRIEF ANALYSIS</span>

            <h1 className="br-hero__heading">
              From Unclear Requests to <em>Clear</em> Project Plans.
            </h1>

            <p className="br-hero__description">
              Turn scattered client messages into a structured project brief.
              BriefReady finds the requirements, surfaces the gaps, and gives
              your team a clear plan to work from.
            </p>

            <div className="br-hero__actions">
              <button
                type="button"
                className="br-btn br-btn--aubergine"
                onClick={handleTryBriefReady}
              >
                Try BriefReady
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            </div>
          </section>

          <section className="br-hero__visual">
            <HeroVisual />
          </section>
        </div>
      </main>

      <section id="about" className="br-landing-info" aria-labelledby="about-heading">
        <div className="br-landing-info__container">
          <span className="br-landing-info__label">ABOUT BRIEFREADY</span>
          <h2 id="about-heading">Clear requirements, from the first conversation.</h2>
          <p>
            BriefReady turns client requests into evidence-based project briefs,
            helping teams identify what is confirmed, unclear, and still missing.
          </p>
        </div>
      </section>

      <section id="features" className="br-landing-info br-landing-info--features" aria-labelledby="features-heading">
        <div className="br-landing-info__container">
          <span className="br-landing-info__label">FEATURES</span>
          <h2 id="features-heading">A clearer path to project readiness.</h2>
          <ul className="br-landing-features">
            <li>AI-assisted requirement analysis with supporting evidence.</li>
            <li>Editable checklists and focused client clarification questions.</li>
            <li>Shareable project briefs with copy and PDF export.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
