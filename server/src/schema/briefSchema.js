import { InvalidAIResponseError } from '../errors/AppError.js';

const REQUIREMENT_STATUSES = [
  'Confirmed',
  'Unclear',
  'Missing',
  'Suggested / Unconfirmed',
];

const REQUIREMENT_CATEGORIES = [
  'Objective',
  'Feature',
  'Content',
  'Design',
  'Technical',
  'Timeline',
  'Deliverable',
  'Constraint',
  'Other',
];

export const BRIEF_ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['requirements', 'questions'],
  properties: {
    requirements: {
      type: 'array',
      description:
        'At most 12 in-scope items. Each non-suggestion must cite an exact source quote.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'requirement',
          'status',
          'source',
          'quote',
          'category',
          'rationale',
          'statusReason',
        ],
        properties: {
          requirement: { type: 'string' },
          status: { type: 'string', enum: REQUIREMENT_STATUSES },
          source: { type: 'string' },
          quote: { type: 'string' },
          category: { type: 'string', enum: REQUIREMENT_CATEGORIES },
          rationale: {
            type: 'string',
            description:
              'For Missing, begin with "Required to deliver..." and explain the direct dependency on the quoted requested scope.',
          },
          statusReason: { type: 'string' },
        },
      },
    },
    questions: {
      type: 'array',
      description: 'At most 6 concise questions about in-scope unclear or necessary missing details.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['question', 'reason'],
        properties: {
          question: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
};

const VALID_STATUSES = new Set(REQUIREMENT_STATUSES);
const VALID_CATEGORIES = new Set(REQUIREMENT_CATEGORIES);

function asNonEmptyString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeText(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function asUniqueRequirements(requirements) {
  const seen = new Set();
  return requirements.filter((item) => {
    const key = normalizeText(item.requirement);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeRequirement(item, sourceTurns) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;

  const requirement = asNonEmptyString(item.requirement);
  const status = asNonEmptyString(item.status);
  if (!requirement || !VALID_STATUSES.has(status)) return null;

  const category = VALID_CATEGORIES.has(item.category) ? item.category : 'Other';
  const rationale = asNonEmptyString(item.rationale);
  const statusReason = asNonEmptyString(item.statusReason);

  if (status === 'Suggested / Unconfirmed') {
    return {
      requirement,
      status,
      source: 'Suggested / Unconfirmed',
      quote: '',
      category,
      rationale,
      statusReason,
    };
  }

  const quote = asNonEmptyString(item.quote);
  const source = asNonEmptyString(item.source);
  const matchingTurn = sourceTurns.find(
    (turn) => turn.source === source && quote && turn.text.includes(quote),
  );
  if (!matchingTurn) return null;
  if (
    status === 'Missing' &&
    !/^required to (deliver|proceed|complete)\b/i.test(rationale)
  ) {
    return null;
  }

  return {
    requirement,
    status,
    source,
    quote,
    category,
    rationale,
    statusReason,
  };
}

function preserveConfirmedRequirements(incoming, previousAnalysis, latestSource) {
  const previous = Array.isArray(previousAnalysis?.requirements)
    ? previousAnalysis.requirements
    : [];
  const result = [...incoming];

  previous
    .filter((item) => item?.status === 'Confirmed' && typeof item.requirement === 'string')
    .forEach((previousItem) => {
      const index = result.findIndex(
        (item) => normalizeText(item.requirement) === normalizeText(previousItem.requirement),
      );

      if (index === -1) {
        result.push(previousItem);
        return;
      }

      const incomingItem = result[index];
      if (incomingItem.status === 'Confirmed') return;

      const justifiedDowngrade =
        incomingItem.status === 'Unclear' &&
        incomingItem.statusReason &&
        incomingItem.source === latestSource;
      if (!justifiedDowngrade) result[index] = previousItem;
    });

  return asUniqueRequirements(result);
}

function buildDerivedAnalysis(requirements, questions) {
  const confirmedRequirements = requirements.filter((item) => item.status === 'Confirmed');
  const unclearRequirements = requirements.filter((item) => item.status === 'Unclear');
  const missingRequirements = requirements.filter((item) => item.status === 'Missing');
  const suggestedRequirements = requirements.filter(
    (item) => item.status === 'Suggested / Unconfirmed',
  );

  const confirmed = confirmedRequirements.map((item) => item.requirement);
  const unclear = unclearRequirements.map((item) => item.requirement);
  const missing = missingRequirements.map((item) => item.requirement);
  const evidence = requirements
    .filter((item) => item.status !== 'Suggested / Unconfirmed')
    .map((item) => ({
      originalStatement: item.quote,
      extractedRequirement: item.requirement,
      evidence: item.rationale || item.statusReason,
      source: item.source,
      category: item.category,
      status: item.status,
    }));

  const checklist = requirements
    .filter((item) => item.status !== 'Suggested / Unconfirmed')
    .map((item) => ({
      requirement: item.requirement,
      status: item.status === 'Confirmed' ? 'Confirmed' : 'To Be Confirmed',
      explanation: item.rationale || item.statusReason,
      source: item.source,
      quote: item.quote,
      category: item.category,
    }));

  const timelineAndDeliverables = requirements
    .filter((item) => ['Timeline', 'Deliverable'].includes(item.category))
    .map((item) => item.requirement);
  const constraints = requirements
    .filter((item) => item.category === 'Constraint')
    .map((item) => item.requirement);
  const objectives = requirements
    .filter((item) => item.category === 'Objective')
    .map((item) => item.requirement);

  return {
    requirements,
    overview: {
      confirmed,
      unclear,
      missing,
      suggested: suggestedRequirements.map((item) => item.requirement),
      counts: {
        confirmed: confirmed.length,
        unclear: unclear.length,
        missing: missing.length,
      },
    },
    evidence,
    checklist,
    questions,
    projectBrief: {
      projectOverview: confirmed.length
        ? confirmed.join('; ')
        : 'No requirements have been explicitly confirmed yet.',
      objectives,
      confirmedScope: confirmed,
      pendingDecisions: [
        ...unclear.map((item) => `Unclear: ${item}`),
        ...missing.map((item) => `Missing: ${item}`),
      ],
      keyRequirements: [...confirmed, ...unclear],
      constraints,
      timelineAndDeliverables,
    },
  };
}

export function validateAndNormalizeAnalysis(
  raw,
  { sourceTurns = [], previousAnalysis = null, latestSource = '', onProgress = () => {} } = {},
) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new InvalidAIResponseError('Analysis output must be a JSON object.');
  }
  if (!Array.isArray(raw.requirements)) {
    throw new InvalidAIResponseError('Missing "requirements" array in AI response.');
  }
  if (!Array.isArray(raw.questions)) {
    throw new InvalidAIResponseError('Missing "questions" array in AI response.');
  }

  const normalizedRequirements = asUniqueRequirements(
    raw.requirements
      .slice(0, 12)
      .map((item) => normalizeRequirement(item, sourceTurns))
      .filter(Boolean),
  );
  const requirements = preserveConfirmedRequirements(
    normalizedRequirements,
    previousAnalysis,
    latestSource,
  );
  onProgress('missing');

  const questions = raw.questions
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map((item) => ({
      question: asNonEmptyString(item.question),
      reason: asNonEmptyString(item.reason),
    }))
    .filter((item) => item.question)
    .slice(0, 6);

  onProgress('brief');
  return buildDerivedAnalysis(requirements, questions);
}
