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

function ChecklistView({ checklist }) {
  if (checklist.length === 0) {
    return <EmptyListNote text="No checklist items generated." />;
  }

  return (
    <div className="br-analysis">
      <div className="br-checklist">
        {checklist.map((item, idx) => {
          const isConfirmed = item.status === 'Confirmed';
          return (
            <div key={idx} className="br-checklist__row">
              <div className="br-checklist__main">
                <span className="br-checklist__req">{item.requirement}</span>
                {item.explanation ? (
                  <p className="br-checklist__desc">{item.explanation}</p>
                ) : null}
              </div>
              <span
                className={`br-status-pill ${
                  isConfirmed ? 'br-status-pill--confirmed' : 'br-status-pill--pending'
                }`}
              >
                {item.status}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function QuestionsView({ questions }) {
  if (questions.length === 0) {
    return (
      <div className="br-analysis">
        <EmptyListNote text="All key clarification questions have been answered." />
      </div>
    );
  }

  return (
    <div className="br-analysis">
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

function ProjectBriefView({ projectBrief }) {
  return (
    <div className="br-analysis br-brief">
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

export default function AnalysisPanel({ activeTab, analysis, isLoading, loadingLabel, placeholder }) {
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
      {activeTab === 'checklist' && <ChecklistView checklist={analysis.checklist} />}
      {activeTab === 'questions' && <QuestionsView questions={analysis.questions} />}
      {activeTab === 'project-brief' && (
        <ProjectBriefView projectBrief={analysis.projectBrief} />
      )}
    </div>
  );
}
