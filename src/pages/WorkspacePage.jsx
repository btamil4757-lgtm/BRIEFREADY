import { useEffect, useState } from 'react';
import AnalysisPanel from '../components/AnalysisPanel';
import HistoryPanel from '../components/HistoryPanel';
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
import { loadProjectHistory, saveProjectHistory } from '../services/projectHistory';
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
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const currentPlaceholder = TAB_PLACEHOLDERS[activeTab];

  useEffect(() => {
    try {
      const savedProjects = loadProjectHistory().sort(
        (left, right) => new Date(right.updatedAt) - new Date(left.updatedAt),
      );
      setProjects(savedProjects);
      if (savedProjects.length) {
        setProject(savedProjects[0]);
        setOriginalRequest(savedProjects[0].originalRequest);
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
  }, []);

  const persistProject = (updatedProject) => {
    const updatedProjects = [
      updatedProject,
      ...projects.filter((savedProject) => savedProject.id !== updatedProject.id),
    ].sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt));
    setProject(updatedProject);
    setProjects(updatedProjects);
    try {
      saveProjectHistory(updatedProjects);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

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
      const now = new Date().toISOString();
      const id =
        globalThis.crypto?.randomUUID?.() ||
        `project-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setHistoryOpen(false);
      persistProject({
        id,
        projectName: (result.projectBrief.projectOverview || trimmed).slice(0, 100),
        originalRequest: trimmed,
        analysis: result,
        checklistItems: createChecklistItems(result.checklist),
        clientResponses: [],
        createdAt: now,
        updatedAt: now,
      });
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

    if (!trimmedRequest || !project) {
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
        previousAnalysis: project.analysis,
        clientResponse: trimmedResponse,
      });
      const now = new Date().toISOString();
      persistProject({
        ...project,
        analysis: updated,
        checklistItems: reconcileChecklistItems(
          project.checklistItems,
          updated.checklist,
        ),
        clientResponses: [
          ...(project.clientResponses || []),
          { response: trimmedResponse, createdAt: now },
        ],
        updatedAt: now,
      });
      setClientResponse('');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update analysis with client response.');
    } finally {
      setIsAnalysing(false);
      setLoadingLabel('');
    }
  };

  const handleChecklistChange = (id, changes) => {
    if (!project) return;
    persistProject({
      ...project,
      checklistItems: updateChecklistItem(project.checklistItems, id, changes),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChecklistRemove = (id) => {
    if (!project) return;
    persistProject({
      ...project,
      checklistItems: setChecklistItemRemoved(project.checklistItems, id, true),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChecklistRestore = (id) => {
    if (!project) return;
    persistProject({
      ...project,
      checklistItems: setChecklistItemRemoved(project.checklistItems, id, false),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChecklistAdd = (requirement, status) => {
    if (!project) return;
    persistProject({
      ...project,
      checklistItems: [
        ...project.checklistItems,
        createManualChecklistItem(requirement, status),
      ],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleOpenProject = (savedProject) => {
    setProject(savedProject);
    setOriginalRequest(savedProject.originalRequest);
    setClientResponse('');
    setActiveTab('overview');
    setHistoryOpen(false);
    setErrorMessage('');
  };

  const handleDeleteProject = (savedProject) => {
    if (!window.confirm(`Delete "${savedProject.projectName}" from project history?`)) {
      return;
    }
    const updatedProjects = projects.filter((item) => item.id !== savedProject.id);
    try {
      saveProjectHistory(updatedProjects);
      setProjects(updatedProjects);
      if (project?.id === savedProject.id) {
        setProject(null);
        setOriginalRequest('');
        setClientResponse('');
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <div className="br-workspace">
      <Navbar
        variant="workspace"
        isHistory={historyOpen}
        onHistory={() => setHistoryOpen((open) => !open)}
      />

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

          {historyOpen ? (
            <HistoryPanel
              projects={projects}
              onOpen={handleOpenProject}
              onDelete={handleDeleteProject}
            />
          ) : (
            <>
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
                disabled={isAnalysing || !project}
                title={
                  project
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
                analysis={project?.analysis || null}
                checklistItems={project?.checklistItems || []}
                onChecklistChange={handleChecklistChange}
                onChecklistRemove={handleChecklistRemove}
                onChecklistRestore={handleChecklistRestore}
                onChecklistAdd={handleChecklistAdd}
                isLoading={isAnalysing}
                loadingLabel={loadingLabel}
                placeholder={currentPlaceholder}
              />
            </div>
          </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
