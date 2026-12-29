import { useState } from 'react';
import AnalysisPanel from '../components/AnalysisPanel';
import Navbar from '../components/Navbar';
import WorkspaceTabs from '../components/WorkspaceTabs';
import { WORKSPACE_TABS } from '../constants/workspaceTabs';
import { analyzeClientRequest, submitClientResponse } from '../services/analysisApi';
import './WorkspacePage.css';

const TAB_PLACEHOLDERS = {
  overview: {
    title: 'Overview',
    description:
      'A high-level summary of the project scope, primary goals, and key constraints will appear here once a request is analysed.',
  },
  evidence: {
    title: 'Evidence',
    description:
      'Extracted quotes, explicit requirements, and supporting references from the client request will be listed here.',
  },
  checklist: {
    title: 'Checklist',
    description:
      'Deliverables, readiness criteria, and missing requirement checks will be tracked here.',
  },
  questions: {
    title: 'Questions',
    description:
      'Clarification questions to resolve ambiguities and gaps in the client request will be surfaced here.',
  },
  'project-brief': {
    title: 'Project Brief',
    description:
      'The final structured project brief ready for your team to work from will be assembled here.',
  },
};

export default function WorkspacePage() {
  const [originalRequest, setOriginalRequest] = useState('');
  const [clientResponse, setClientResponse] = useState('');
  const [activeTab, setActiveTab] = useState(WORKSPACE_TABS[0].id);
  const [analysis, setAnalysis] = useState(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const currentPlaceholder = TAB_PLACEHOLDERS[activeTab];

  const handleAnalyseRequest = async () => {
    const trimmed = originalRequest.trim();
    if (!trimmed) {
      setErrorMessage('Please enter an Original Client Request before analysing.');
      return;
    }

    setErrorMessage('');
    setIsAnalysing(true);
    setLoadingLabel('Analysing Original Client Request...');

    try {
      const result = await analyzeClientRequest(trimmed);
      setAnalysis(result);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to analyse the client request.');
    } finally {
      setIsAnalysing(false);
      setLoadingLabel('');
    }
  };

  const handleClientResponseSubmit = async () => {
    const trimmedRequest = originalRequest.trim();
    const trimmedResponse = clientResponse.trim();

    if (!trimmedRequest || !analysis) {
      setErrorMessage('Please analyse an Original Client Request before submitting a client answer.');
      return;
    }

    if (!trimmedResponse) {
      setErrorMessage('Please enter a Client Response before clicking Your Client Answer.');
      return;
    }

    setErrorMessage('');
    setIsAnalysing(true);
    setLoadingLabel('Updating brief with Client Response...');

    try {
      const updated = await submitClientResponse({
        originalRequest: trimmedRequest,
        previousAnalysis: analysis,
        clientResponse: trimmedResponse,
      });
      setAnalysis(updated);
      setClientResponse('');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update analysis with client response.');
    } finally {
      setIsAnalysing(false);
      setLoadingLabel('');
    }
  };

  return (
    <div className="br-workspace">
      <Navbar variant="workspace" />

      <main className="br-workspace__main">
        <div className="br-workspace__container">
          {errorMessage ? (
            <div className="br-alert" role="alert">
              <span>{errorMessage}</span>
              <button
                type="button"
                className="br-alert__close"
                onClick={() => setErrorMessage('')}
                aria-label="Dismiss error message"
              >
                ×
              </button>
            </div>
          ) : null}

          {/* Top Input Section: Original Client Request */}
          <section className="br-card br-card--primary" aria-labelledby="original-request-heading">
            <div className="br-card__header">
              <div>
                <h1 id="original-request-heading" className="br-card__title">
                  Original Client Request
                </h1>
                <p className="br-card__subtitle">
                  Paste the raw email, chat message, or notes from your client.
                </p>
              </div>
            </div>

            <textarea
              className="br-textarea br-textarea--large"
              placeholder="Paste or type the client's original project request here..."
              value={originalRequest}
              onChange={(e) => setOriginalRequest(e.target.value)}
              rows={7}
              disabled={isAnalysing}
            />

            <div className="br-card__footer">
              <button
                type="button"
                className="br-btn br-btn--analyse"
                onClick={handleAnalyseRequest}
                disabled={isAnalysing}
              >
                {isAnalysing ? 'Analysing...' : 'Analyse Request'}
              </button>
            </div>
          </section>

          {/* Secondary Input Section: Client Response */}
          <section className="br-card br-card--secondary" aria-labelledby="client-response-heading">
            <div className="br-card__header">
              <div>
                <h2 id="client-response-heading" className="br-card__title br-card__title--sm">
                  Client Response
                </h2>
                <p className="br-card__subtitle">
                  Add follow-up answers or clarifications provided by the client.
                </p>
              </div>
            </div>

            <textarea
              className="br-textarea br-textarea--medium"
              placeholder="Enter future client clarification answers here..."
              value={clientResponse}
              onChange={(e) => setClientResponse(e.target.value)}
              rows={4}
              disabled={isAnalysing}
            />

            <div className="br-card__footer">
              <button
                type="button"
                className="br-btn br-btn--client-answer"
                onClick={handleClientResponseSubmit}
                disabled={isAnalysing || !analysis}
                title={
                  analysis
                    ? 'Update all tabs using this client response'
                    : 'Analyse an Original Client Request first'
                }
              >
                Your Client Answer
              </button>
            </div>
          </section>

          {/* Navigation Tabs & Content Panel */}
          <section className="br-output-section" aria-label="Project Analysis Output">
            <WorkspaceTabs activeTab={activeTab} onSelectTab={setActiveTab} />

            <div
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
            >
              <AnalysisPanel
                activeTab={activeTab}
                analysis={analysis}
                isLoading={isAnalysing}
                loadingLabel={loadingLabel}
                placeholder={currentPlaceholder}
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
