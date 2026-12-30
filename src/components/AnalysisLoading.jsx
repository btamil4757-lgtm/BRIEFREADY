const ANALYSIS_STAGES = [
  {
    id: 'extracting',
    label: 'Extracting requirements',
    detail: 'Gemini is identifying only the scope expressed by the client.',
  },
  {
    id: 'checking',
    label: 'Checking supporting evidence',
    detail: 'Each cited quote is checked against its original source text.',
  },
  {
    id: 'missing',
    label: 'Identifying unclear and necessary missing details',
    detail: 'Optional ideas are kept separate from required decisions.',
  },
  {
    id: 'brief',
    label: 'Preparing project brief',
    detail: 'The brief is assembled from validated requirements.',
  },
];

export default function AnalysisLoading({ stage }) {
  const activeIndex = Math.max(0, ANALYSIS_STAGES.findIndex((item) => item.id === stage));
  const activeStage = ANALYSIS_STAGES[activeIndex];

  return (
    <div className="br-loading br-loading--stages" role="status" aria-live="polite">
      <span className="br-spinner" aria-hidden="true" />
      <p className="br-loading__title">{activeStage.label}</p>
      <p className="br-loading__subtitle">{activeStage.detail}</p>
      <ol className="br-loading__stages">
        {ANALYSIS_STAGES.map((item, index) => (
          <li
            key={item.id}
            className={
              index < activeIndex
                ? 'is-complete'
                : index === activeIndex
                  ? 'is-active'
                  : ''
            }
            aria-current={index === activeIndex ? 'step' : undefined}
          >
            {item.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
