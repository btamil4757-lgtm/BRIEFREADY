import { useState } from 'react';
import {
  downloadProjectBriefPdf,
  formatProjectBrief,
} from '../services/projectBriefExport';
import './AnalysisPanel.css';

function EmptyListNote({ text }) {
  return <p className="br-analysis__empty-note">{text}</p>;
}

function OverviewView({ overview }) {
  const { confirmed, unclear, missing, counts } = overview;

  return (
    <div className="br-analysis">
      <div className="br-stats-row">
        <div className="br-stat-box br-stat-box--confirmed">
          <span className="br-stat-box__count">{counts.confirmed}</span>
          <span className="br-stat-box__label">Confirmed</span>
        </div>
        <div className="br-stat-box br-stat-box--unclear">
          <span className="br-stat-box__count">{counts.unclear}</span>
          <span className="br-stat-box__label">Unclear</span>
        </div>
        <div className="br-stat-box br-stat-box--missing">
          <span className="br-stat-box__count">{counts.missing}</span>
          <span className="br-stat-box__label">Missing</span>
        </div>
      </div>

      <div className="br-overview-grid">
        <div className="br-overview-group">
          <h3 className="br-section-heading">Confirmed Requirements</h3>
          {confirmed.length > 0 ? (
            <ul className="br-bullet-list">
              {confirmed.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <EmptyListNote text="No requirements explicitly confirmed yet." />
          )}
        </div>

        <div className="br-overview-group">
          <h3 className="br-section-heading">Unclear Requirements</h3>
          {unclear.length > 0 ? (
            <ul className="br-bullet-list br-bullet-list--unclear">
              {unclear.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <EmptyListNote text="No ambiguous or unclear requirements remaining." />
          )}
        </div>

        <div className="br-overview-group">
          <h3 className="br-section-heading">Missing Requirements</h3>
          {missing.length > 0 ? (
            <ul className="br-bullet-list br-bullet-list--missing">
              {missing.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <EmptyListNote text="No missing information identified." />
          )}
        </div>
      </div>
    </div>
  );
}

function EvidenceView({ evidence }) {
  if (evidence.length === 0) {
    return <EmptyListNote text="No supporting evidence items were extracted." />;
  }

  return (
    <div className="br-analysis">
      <div className="br-evidence-list">
        {evidence.map((item, idx) => (
          <article key={idx} className="br-evidence-item">
            <div className="br-evidence-item__quote">
              <span className="br-field-label">Original Client Statement</span>
              <blockquote>“{item.originalStatement}”</blockquote>
            </div>
            <div className="br-evidence-item__details">
              <div>
                <span className="br-field-label">Extracted Requirement</span>
                <p className="br-evidence-item__req">{item.extractedRequirement}</p>
              </div>
              {item.evidence ? (
                <div>
                  <span className="br-field-label">Relevant Evidence</span>
                  <p className="br-evidence-item__note">{item.evidence}</p>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

async function copyText(text, setNotice) {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error('Clipboard access is unavailable.');
    }
    await navigator.clipboard.writeText(text);
    setNotice('Copied to clipboard.');
  } catch {
    setNotice('Copy failed. Allow clipboard access in your browser and try again.');
  }
}

function ChecklistView({
  checklistItems,
  onChecklistChange,
  onChecklistRemove,
  onChecklistRestore,
  onChecklistAdd,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [newRequirement, setNewRequirement] = useState('');
  const [newStatus, setNewStatus] = useState('To Be Confirmed');
  const activeItems = checklistItems.filter((item) => !item.removed);
  const removedItems = checklistItems.filter((item) => item.removed);

  const addRequirement = (event) => {
    event.preventDefault();
    const requirement = newRequirement.trim();
    if (!requirement) return;
    onChecklistAdd(requirement, newStatus);
    setNewRequirement('');
    setNewStatus('To Be Confirmed');
    setIsAdding(false);
  };

  const renderItem = (item, removed = false) => (
    <div
      key={item.id}
      className={`br-checklist__row ${item.source === 'manual' ? 'br-checklist__row--manual' : ''} ${
        removed ? 'br-checklist__row--removed' : ''
      }`}
    >
      <div className="br-checklist__main">
        {!removed ? (
          <input
            className="br-checklist__edit"
            aria-label={`Edit requirement: ${item.requirement || 'Untitled requirement'}`}
            value={item.requirement}
            onChange={(event) =>
              onChecklistChange(item.id, { requirement: event.target.value })
            }
          />
        ) : (
          <span className="br-checklist__req">{item.requirement}</span>
        )}
        {item.explanation ? (
          <p className="br-checklist__desc">{item.explanation}</p>
        ) : null}
        <span className="br-checklist__source">
          {item.source === 'manual' ? 'Added by you' : 'AI generated'}
        </span>
      </div>
      <div className="br-checklist__controls">
        {!removed ? (
          <>
            <label className="br-sr-only" htmlFor={`checklist-status-${item.id}`}>
              Status for {item.requirement}
            </label>
            <select
              id={`checklist-status-${item.id}`}
              className="br-checklist__status-select"
              value={item.status}
              onChange={(event) =>
                onChecklistChange(item.id, { status: event.target.value })
              }
            >
              <option value="Confirmed">Confirmed</option>
              <option value="To Be Confirmed">To Be Confirmed</option>
            </select>
            <button
              type="button"
              className="br-inline-btn"
              onClick={() => onChecklistRemove(item.id)}
              aria-label={`Remove ${item.requirement}`}
            >
              Remove
            </button>
          </>
        ) : (
          <button
            type="button"
            className="br-inline-btn"
            onClick={() => onChecklistRestore(item.id)}
          >
            Restore
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="br-analysis">
      <div className="br-checklist-heading">
        <div>
          <h3 className="br-section-heading">Requirements</h3>
          <p className="br-analysis__empty-note">Edit text or status; changes are saved automatically.</p>
        </div>
        <button
          type="button"
          className="br-action-btn br-action-btn--primary"
          onClick={() => setIsAdding((current) => !current)}
        >
          Add Requirement
        </button>
      </div>

      {isAdding ? (
        <form className="br-checklist-add" onSubmit={addRequirement}>
          <label className="br-sr-only" htmlFor="new-checklist-requirement">
            Requirement
          </label>
          <input
            id="new-checklist-requirement"
            className="br-checklist__edit"
            autoFocus
            value={newRequirement}
            onChange={(event) => setNewRequirement(event.target.value)}
            placeholder="Enter a requirement"
          />
          <label className="br-sr-only" htmlFor="new-checklist-status">
            Requirement status
          </label>
          <select
            id="new-checklist-status"
            className="br-checklist__status-select"
            value={newStatus}
            onChange={(event) => setNewStatus(event.target.value)}
          >
            <option value="Confirmed">Confirmed</option>
            <option value="To Be Confirmed">To Be Confirmed</option>
          </select>
          <button
            type="submit"
            className="br-action-btn br-action-btn--primary"
            disabled={!newRequirement.trim()}
          >
            Add
          </button>
          <button
            type="button"
            className="br-action-btn"
            onClick={() => setIsAdding(false)}
          >
            Cancel
          </button>
        </form>
      ) : null}

      <div className="br-checklist">
        {activeItems.length ? (
          activeItems.map((item) => renderItem(item))
        ) : (
          <EmptyListNote text="No active requirements. Add one or restore a removed item." />
        )}
      </div>

      <section className="br-removed-items" aria-labelledby="removed-items-heading">
        <h3 id="removed-items-heading" className="br-section-heading">
          Removed Items
        </h3>
        <div className="br-checklist">
          {removedItems.length ? (
            removedItems.map((item) => renderItem(item, true))
          ) : (
            <EmptyListNote text="No removed requirements." />
          )}
        </div>
      </section>
    </div>
  );
}

function QuestionsView({ questions, copyNotice, onCopy }) {
  if (questions.length === 0) {
    return (
      <div className="br-analysis">
        <EmptyListNote text="All key clarification questions have been answered." />
      </div>
    );
  }

  return (
    <div className="br-analysis">
      <div className="br-view-actions">
        <span className="br-copy-notice" role="status" aria-live="polite">
          {copyNotice}
        </span>
        <button
          type="button"
          className="br-action-btn br-action-btn--primary"
          onClick={() =>
            onCopy(
              questions.map((item, index) => `${index + 1}. ${item.question}`).join('\n'),
              'all',
            )
          }
        >
          Copy all Questions
        </button>
      </div>
      <ol className="br-questions-list">
        {questions.map((item, idx) => (
          <li key={idx} className="br-question-item">
            <span className="br-question-item__num">{idx + 1}</span>
            <div className="br-question-item__body">
              <p className="br-question-item__text">{item.question}</p>
              {item.reason ? (
                <p className="br-question-item__reason">{item.reason}</p>
              ) : null}
            </div>
            <button
              type="button"
              className="br-inline-btn"
              onClick={() => onCopy(item.question, 'single')}
              aria-label={`Copy question ${idx + 1}`}
            >
              Copy
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function BriefSectionList({ title, items }) {
  return (
    <div className="br-brief-section">
      <h3 className="br-section-heading">{title}</h3>
      {items.length > 0 ? (
        <ul className="br-bullet-list">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      ) : (
        <EmptyListNote text="Not specified yet." />
      )}
    </div>
  );
}

function ProjectBriefView({ projectBrief, copyNotice, onCopy, onDownload }) {
  return (
    <div className="br-analysis br-brief">
      <div className="br-view-actions">
        <span className="br-copy-notice" role="status" aria-live="polite">
          {copyNotice}
        </span>
        <button
          type="button"
          className="br-action-btn"
          onClick={() => onCopy(formatProjectBrief(projectBrief))}
        >
          Copy Project Brief
        </button>
        <button
          type="button"
          className="br-action-btn br-action-btn--primary"
          onClick={onDownload}
        >
          Download as PDF
        </button>
      </div>
      <div className="br-brief-section br-brief-section--full">
        <h3 className="br-section-heading">Project Overview</h3>
        <p className="br-brief-overview">{projectBrief.projectOverview}</p>
      </div>

      <div className="br-brief-grid">
        <BriefSectionList title="Objectives" items={projectBrief.objectives} />
        <BriefSectionList title="Confirmed Scope" items={projectBrief.confirmedScope} />
        <BriefSectionList title="Pending Decisions" items={projectBrief.pendingDecisions} />
        <BriefSectionList title="Key Requirements" items={projectBrief.keyRequirements} />
        <BriefSectionList title="Constraints" items={projectBrief.constraints} />
        <BriefSectionList
          title="Timeline and Deliverables"
          items={projectBrief.timelineAndDeliverables}
        />
      </div>
    </div>
  );
}

export default function AnalysisPanel({
  activeTab,
  analysis,
  checklistItems,
  onChecklistChange,
  onChecklistRemove,
  onChecklistRestore,
  onChecklistAdd,
  isLoading,
  loadingLabel,
  placeholder,
}) {
  const [copyNotice, setCopyNotice] = useState('');

  const handleCopy = (text, kind) => {
    copyText(text, setCopyNotice);
    if (kind === 'all') {
      setCopyNotice('Copying questions...');
    } else if (kind === 'single') {
      setCopyNotice('Copying question...');
    }
  };

  const handleDownload = () => {
    try {
      downloadProjectBriefPdf(analysis.projectBrief);
      setCopyNotice('PDF downloaded.');
    } catch (error) {
      setCopyNotice(`PDF download failed: ${error.message}`);
    }
  };

  if (isLoading) {
    return (
      <div className="br-output-panel br-output-panel--centered">
        <div className="br-loading">
          <span className="br-spinner" aria-hidden="true" />
          <p className="br-loading__title">{loadingLabel || 'Analysing request...'}</p>
          <p className="br-loading__subtitle">
            Gemini AI is reviewing the client details and structuring your brief.
          </p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="br-output-panel br-output-panel--centered">
        <div className="br-output-panel__empty">
          <div className="br-output-panel__badge">{placeholder.title}</div>
          <h3 className="br-output-panel__heading">{placeholder.title} will appear here</h3>
          <p className="br-output-panel__text">{placeholder.description}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="br-output-panel">
      {activeTab === 'overview' && <OverviewView overview={analysis.overview} />}
      {activeTab === 'evidence' && <EvidenceView evidence={analysis.evidence} />}
      {activeTab === 'checklist' && (
        <ChecklistView
          checklistItems={checklistItems}
          onChecklistChange={onChecklistChange}
          onChecklistRemove={onChecklistRemove}
          onChecklistRestore={onChecklistRestore}
          onChecklistAdd={onChecklistAdd}
        />
      )}
      {activeTab === 'questions' && (
        <QuestionsView
          questions={analysis.questions}
          copyNotice={copyNotice}
          onCopy={handleCopy}
        />
      )}
      {activeTab === 'project-brief' && (
        <ProjectBriefView
          projectBrief={analysis.projectBrief}
          copyNotice={copyNotice}
          onCopy={(text) => handleCopy(text)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}
