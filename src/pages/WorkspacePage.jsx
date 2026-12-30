import { useEffect, useRef, useState } from 'react';
import AnalysisPanel from '../components/AnalysisPanel';
import AnalysisLoading from '../components/AnalysisLoading';
import Navbar from '../components/Navbar';
import WorkspaceTabs from '../components/WorkspaceTabs';
import { WORKSPACE_TABS } from '../constants/workspaceTabs';
import { analyzeClientRequest, submitClientResponse } from '../services/analysisApi';
import {
  createChecklistItems,
  createManualChecklistItem,
  reconcileChecklistItems,
  setChecklistItemRemoved,
  updateChecklistItem,
} from '../services/checklistState';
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

function OriginalRequestPanel({ sourceTurns, highlightedEvidence }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const highlightRef = useRef(null);

  useEffect(() => {
    if (highlightedEvidence && isExpanded) {
      highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedEvidence, isExpanded]);

  const renderTurnText = (turn) => {
    const quote = highlightedEvidence?.source === turn.source
      ? highlightedEvidence.quote
      : '';
    const quoteStart = quote ? turn.text.indexOf(quote) : -1;
    if (quoteStart < 0) return turn.text;

    return (
      <>
        {turn.text.slice(0, quoteStart)}
        <mark ref={highlightRef} className="br-original-request__highlight">
          {quote}
        </mark>
        {turn.text.slice(quoteStart + quote.length)}
      </>
    );
  };

  return (
    <section className="br-original-request" aria-label="Original Request reference">
      <button
        type="button"
        className="br-original-request__toggle"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <span>Original Request</span>
        <span className="br-original-request__meta">
          {sourceTurns.length} source {sourceTurns.length === 1 ? 'turn' : 'turns'}
          <span aria-hidden="true">{isExpanded ? '−' : '+'}</span>
        </span>
      </button>
      {isExpanded ? (
        <div className="br-original-request__content">
          {sourceTurns.map((turn) => (
            <article key={turn.source} className="br-original-request__turn">
              <h3>{turn.source}</h3>
              <p>{renderTurnText(turn)}</p>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default function WorkspacePage() {
  const [originalRequest, setOriginalRequest] = useState('');
  const [sourceTurns, setSourceTurns] = useState([]);
  const [clientResponse, setClientResponse] = useState('');
  const [activeTab, setActiveTab] = useState(WORKSPACE_TABS[0].id);
  const [analysis, setAnalysis] = useState(null);
  const [projectBrief, setProjectBrief] = useState(null);
  const [briefOverrides, setBriefOverrides] = useState({});
  const [checklistItems, setChecklistItems] = useState([]);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [loadingStage, setLoadingStage] = useState('extracting');
  const [highlightedEvidence, setHighlightedEvidence] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const currentPlaceholder = TAB_PLACEHOLDERS[activeTab];
  const isRequestOutOfSync =
    Boolean(analysis) && originalRequest.trim() !== (sourceTurns[0]?.text || '');

  const handleProgress = (stage) => {
    setLoadingStage(stage);
  };

  const handleAnalyseRequest = async () => {
    const trimmed = originalRequest.trim();
    if (!trimmed) {
      setErrorMessage('Please enter an Original Client Request before analysing.');
      return;
    }

    setErrorMessage('');
    setIsAnalysing(true);
    setLoadingStage('extracting');

    try {
      const result = await analyzeClientRequest(trimmed, handleProgress);
      setAnalysis(result);
      setProjectBrief(result.projectBrief);
      setBriefOverrides({});
      setChecklistItems(createChecklistItems(result.checklist));
      setSourceTurns([{ source: 'Request v1', text: trimmed }]);
      setClientResponse('');
      setHighlightedEvidence(null);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to analyse the client request.');
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleClientResponseSubmit = async () => {
    const trimmedResponse = clientResponse.trim();
    const requestSource = sourceTurns[0]?.text || originalRequest.trim();

    if (!requestSource || !analysis) {
      setErrorMessage('Please analyse the Original Client Request before submitting a client answer.');
      return;
    }
    if (isRequestOutOfSync) {
      setErrorMessage('The request has changed. Re-analyse it before submitting a client answer.');
      return;
    }
    if (!trimmedResponse) {
      setErrorMessage('Please enter a Client Response before clicking Your Client Answer.');
      return;
    }

    setErrorMessage('');
    setIsAnalysing(true);
    setLoadingStage('extracting');

    try {
      const updated = await submitClientResponse({
        originalRequest: requestSource,
        previousAnalysis: analysis,
        clientResponse: trimmedResponse,
        sourceTurns,
        onProgress: handleProgress,
      });
      setAnalysis(updated);
      setProjectBrief({ ...updated.projectBrief, ...briefOverrides });
      setChecklistItems((items) => reconcileChecklistItems(items, updated.checklist));
      setSourceTurns((turns) => [
        ...turns,
        { source: `Client Reply v${turns.length + 1}`, text: trimmedResponse },
      ]);
      setClientResponse('');
      setHighlightedEvidence(null);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update analysis with client response.');
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleBriefChange = (field, value) => {
    setProjectBrief((brief) => ({ ...brief, [field]: value }));
    setBriefOverrides((overrides) => ({ ...overrides, [field]: value }));
  };

  const handleChecklistChange = (id, changes) => {
    setChecklistItems((items) => updateChecklistItem(items, id, changes));
  };

  const handleChecklistRemove = (id) => {
    setChecklistItems((items) => setChecklistItemRemoved(items, id, true));
  };

  const handleChecklistRestore = (id) => {
    setChecklistItems((items) => setChecklistItemRemoved(items, id, false));
  };

  const handleChecklistAdd = (requirement) => {
    setChecklistItems((items) => [...items, createManualChecklistItem(requirement)]);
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
              onChange={(event) => setOriginalRequest(event.target.value)}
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

          {isAnalysing && !analysis ? (
            <section className="br-output-panel br-output-panel--centered">
              <AnalysisLoading stage={loadingStage} />
            </section>
          ) : null}

          {analysis ? (
            <>
              <section
                className="br-card br-card--secondary"
                aria-labelledby="client-response-heading"
              >
                <div className="br-card__header">
                  <div>
                    <h2
                      id="client-response-heading"
                      className="br-card__title br-card__title--sm"
                    >
                      Client Response
                    </h2>
                    <p className="br-card__subtitle">
                      {isRequestOutOfSync
                        ? 'Re-analyse the updated request before submitting a client answer.'
                        : 'Add follow-up answers or clarifications provided by the client.'}
                    </p>
                  </div>
                </div>

                <textarea
                  className="br-textarea br-textarea--medium"
                  placeholder="Enter future client clarification answers here..."
                  value={clientResponse}
                  onChange={(event) => setClientResponse(event.target.value)}
                  rows={4}
                  disabled={isAnalysing || isRequestOutOfSync}
                />

                <div className="br-card__footer br-card__footer--client-answer">
                  <button
                    type="button"
                    className="br-btn br-btn--client-answer"
                    onClick={handleClientResponseSubmit}
                  disabled={isAnalysing || isRequestOutOfSync}
                    title="Update all tabs using this client response"
                  >
                    Your Client Answer
                  </button>
                </div>
              </section>

              <section className="br-output-section" aria-label="Project Analysis Output">
                <OriginalRequestPanel
                  sourceTurns={sourceTurns}
                  highlightedEvidence={highlightedEvidence}
                />
                <WorkspaceTabs activeTab={activeTab} onSelectTab={setActiveTab} />

                <div
                  role="tabpanel"
                  id={`panel-${activeTab}`}
                  aria-labelledby={`tab-${activeTab}`}
                >
                  <AnalysisPanel
                    activeTab={activeTab}
                    analysis={analysis}
                    projectBrief={projectBrief}
                    manualBriefFields={Object.keys(briefOverrides)}
                    onBriefChange={handleBriefChange}
                    checklistItems={checklistItems}
                    onChecklistChange={handleChecklistChange}
                    onChecklistRemove={handleChecklistRemove}
                    onChecklistRestore={handleChecklistRestore}
                    onChecklistAdd={handleChecklistAdd}
                    onEvidenceSelect={setHighlightedEvidence}
                    isLoading={isAnalysing}
                    loadingStage={loadingStage}
                    placeholder={currentPlaceholder}
                  />
                </div>
              </section>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
