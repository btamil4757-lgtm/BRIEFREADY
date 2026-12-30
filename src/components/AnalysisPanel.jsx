import { useState } from 'react';
import AnalysisLoading from './AnalysisLoading';
import {
  downloadProjectBriefPdf,
  formatProjectBrief,
} from '../services/projectBriefExport';
import { REQUIREMENT_CATEGORIES } from '../services/checklistState';
import './AnalysisPanel.css';

function EmptyListNote({ text }) {
  return <p className="br-analysis__empty-note">{text}</p>;
}

function OverviewView({ overview }) {
  const { confirmed, unclear, missing, suggested, counts } = overview;
  const groups = [
    { title: 'Confirmed Requirements', items: confirmed, className: '' },
    { title: 'Unclear Requirements', items: unclear, className: 'br-overview-group--unclear' },
    { title: 'Missing Decisions', items: missing, className: 'br-overview-group--missing' },
    {
      title: 'Suggested / Unconfirmed',
      items: suggested,
      className: 'br-overview-group--suggested',
    },
  ];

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
        {groups.map((group) => (
          <div key={group.title} className={`br-overview-group ${group.className}`}>
            <h3 className="br-section-heading">{group.title}</h3>
            {group.items.length > 0 ? (
              <ul className="br-bullet-list">
                {group.items.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <EmptyListNote
                text={
                  group.title === 'Suggested / Unconfirmed'
                    ? 'No optional suggestions.'
                    : `No ${group.title.toLowerCase()} identified.`
                }
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function EvidenceView({ evidence, onEvidenceSelect }) {
  if (evidence.length === 0) {
    return <EmptyListNote text="No supporting evidence items were extracted." />;
  }

  return (
    <div className="br-analysis">
      <div className="br-evidence-list">
        {evidence.map((item, index) => (
          <button
            key={`${item.source}-${item.originalStatement}-${index}`}
            type="button"
            className="br-evidence-item"
            onClick={() =>
              onEvidenceSelect({ source: item.source, quote: item.originalStatement })
            }
            aria-label={`Show quote from ${item.source} in Original Request`}
          >
            <div className="br-evidence-item__quote">
              <span className="br-field-label">Supporting Client Quote</span>
              <blockquote>“{item.originalStatement}”</blockquote>
              <span className="br-evidence-item__source">{item.source}</span>
            </div>
            <div className="br-evidence-item__details">
              <div>
                <span className="br-field-label">Extracted Requirement</span>
                <p className="br-evidence-item__req">{item.extractedRequirement}</p>
              </div>
              <div className="br-evidence-item__metadata">
                <span>{item.status}</span>
                <span>{item.category}</span>
              </div>
              {item.evidence ? (
                <div>
                  <span className="br-field-label">Reason</span>
                  <p className="br-evidence-item__note">{item.evidence}</p>
                </div>
              ) : null}
            </div>
          </button>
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
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Feature');
  const [newStatus, setNewStatus] = useState('To Be Confirmed');
  const activeItems = checklistItems.filter((item) => !item.removed);
  const removedItems = checklistItems.filter((item) => item.removed);

  const addRequirement = (event) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    onChecklistAdd({ title, category: newCategory, status: newStatus });
    setNewTitle('');
    setNewCategory('Feature');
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
          {item.source === 'manual'
            ? `Added by you · ${item.category}`
            : `${item.sourceTurn} · ${item.category}`}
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
          <p className="br-analysis__empty-note">
            Edit text or status; changes are saved automatically.
          </p>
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
          <label className="br-sr-only" htmlFor="new-checklist-title">
            Requirement title
          </label>
          <input
            id="new-checklist-title"
            className="br-checklist__edit"
            autoFocus
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="Requirement title"
          />
          <label className="br-sr-only" htmlFor="new-checklist-category">
            Requirement category
          </label>
          <select
            id="new-checklist-category"
            className="br-checklist__status-select"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
          >
            {REQUIREMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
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
            disabled={!newTitle.trim()}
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
        {questions.map((item, index) => (
          <li key={`${item.question}-${index}`} className="br-question-item">
            <span className="br-question-item__num">{index + 1}</span>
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
              aria-label={`Copy question ${index + 1}`}
            >
              Copy
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function EditableBriefSection({ title, field, content, edited, onSave, fullWidth = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const isList = Array.isArray(content);

  const beginEditing = () => {
    setDraft(isList ? content.join('\n') : content);
    setIsEditing(true);
  };

  const save = () => {
    onSave(field, isList ? draft.split(/\r?\n/).map((item) => item.trim()).filter(Boolean) : draft.trim());
    setIsEditing(false);
  };

  return (
    <section
      className={`br-brief-section ${fullWidth ? 'br-brief-section--full' : ''}`}
      aria-label={title}
    >
      <div className="br-brief-section__heading">
        <h3 className="br-section-heading">{title}</h3>
        {edited ? <span className="br-manual-badge">Edited by you</span> : null}
        {!isEditing ? (
          <button type="button" className="br-inline-btn" onClick={beginEditing}>
            Edit
          </button>
        ) : null}
      </div>

      {isEditing ? (
        <div className="br-brief-edit">
          <label className="br-sr-only" htmlFor={`brief-edit-${field}`}>
            Edit {title}
          </label>
          <textarea
            id={`brief-edit-${field}`}
            className="br-brief-edit__input"
            rows={Math.max(3, isList ? content.length + 1 : 4)}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="br-brief-edit__actions">
            <button type="button" className="br-action-btn br-action-btn--primary" onClick={save}>
              Save
            </button>
            <button type="button" className="br-action-btn" onClick={() => setIsEditing(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : isList ? (
        content.length > 0 ? (
          <ul className="br-bullet-list">
            {content.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        ) : (
          <EmptyListNote text="Not specified yet." />
        )
      ) : (
        <p className="br-brief-overview">{content || 'Not specified yet.'}</p>
      )}
    </section>
  );
}

function ProjectBriefView({
  projectBrief,
  manualBriefFields,
  onBriefChange,
  copyNotice,
  onCopy,
  onDownload,
}) {
  const sections = [
    ['Objectives', 'objectives'],
    ['Confirmed Scope', 'confirmedScope'],
    ['Pending Decisions', 'pendingDecisions'],
    ['Key Requirements', 'keyRequirements'],
    ['Constraints', 'constraints'],
    ['Timeline and Deliverables', 'timelineAndDeliverables'],
  ];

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

      <EditableBriefSection
        title="Project Overview"
        field="projectOverview"
        content={projectBrief.projectOverview}
        edited={manualBriefFields.includes('projectOverview')}
        onSave={onBriefChange}
        fullWidth
      />
      <div className="br-brief-grid">
        {sections.map(([title, field]) => (
          <EditableBriefSection
            key={field}
            title={title}
            field={field}
            content={projectBrief[field]}
            edited={manualBriefFields.includes(field)}
            onSave={onBriefChange}
          />
        ))}
      </div>
    </div>
  );
}

export default function AnalysisPanel({
  activeTab,
  analysis,
  projectBrief,
  manualBriefFields,
  onBriefChange,
  checklistItems,
  onChecklistChange,
  onChecklistRemove,
  onChecklistRestore,
  onChecklistAdd,
  onEvidenceSelect,
  isLoading,
  loadingStage,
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
      downloadProjectBriefPdf(projectBrief);
      setCopyNotice('PDF downloaded.');
    } catch (error) {
      setCopyNotice(`PDF download failed: ${error.message}`);
    }
  };

  if (isLoading) {
    return (
      <div className="br-output-panel br-output-panel--centered">
        <AnalysisLoading stage={loadingStage} />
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
      {activeTab === 'evidence' && (
        <EvidenceView evidence={analysis.evidence} onEvidenceSelect={onEvidenceSelect} />
      )}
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
      {activeTab === 'project-brief' && projectBrief ? (
        <ProjectBriefView
          projectBrief={projectBrief}
          manualBriefFields={manualBriefFields}
          onBriefChange={onBriefChange}
          copyNotice={copyNotice}
          onCopy={(text) => handleCopy(text)}
          onDownload={handleDownload}
        />
      ) : null}
    </div>
  );
}
