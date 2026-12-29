import './HistoryPanel.css';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
}

export default function HistoryPanel({ projects, onOpen, onDelete }) {
  return (
    <section className="br-history" aria-labelledby="history-heading">
      <header className="br-history__header">
        <div>
          <h1 id="history-heading" className="br-history__title">Project History</h1>
          <p className="br-history__subtitle">
            Saved analyses, clarification updates, and checklist edits on this device.
          </p>
        </div>
      </header>

      {projects.length ? (
        <div className="br-history__list">
          {projects.map((project) => (
            <article className="br-history__item" key={project.id}>
              <div className="br-history__details">
                <h2 className="br-history__name">
                  {project.projectName || project.originalRequest || 'Untitled project'}
                </h2>
                <p className="br-history__date">
                  Created {formatDate(project.createdAt)}
                </p>
                <p className="br-history__date">
                  Last updated {formatDate(project.updatedAt)}
                </p>
              </div>
              <div className="br-history__actions">
                <button
                  type="button"
                  className="br-action-btn br-action-btn--primary"
                  onClick={() => onOpen(project)}
                >
                  Open Project
                </button>
                <button
                  type="button"
                  className="br-action-btn"
                  onClick={() => onDelete(project)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="br-history__empty">
          <h2>No saved projects yet</h2>
          <p>Successfully analysed requests will appear here.</p>
        </div>
      )}
    </section>
  );
}
