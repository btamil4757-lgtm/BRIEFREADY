import { InvalidAIResponseError } from '../errors/AppError.js';

export const BRIEF_ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['overview', 'evidence', 'checklist', 'questions', 'projectBrief'],
  properties: {
    overview: {
      type: 'object',
      additionalProperties: false,
      required: ['confirmed', 'unclear', 'missing', 'counts'],
      properties: {
        confirmed: {
          type: 'array',
          items: { type: 'string' },
          description: 'Requirements explicitly confirmed by the client without ambiguity.',
        },
        unclear: {
          type: 'array',
          items: { type: 'string' },
          description: 'Requirements mentioned by the client that are ambiguous or need clarification.',
        },
        missing: {
          type: 'array',
          items: { type: 'string' },
          description: 'Important project details or requirements not yet provided by the client.',
        },
        counts: {
          type: 'object',
          additionalProperties: false,
          required: ['confirmed', 'unclear', 'missing'],
          properties: {
            confirmed: { type: 'integer' },
            unclear: { type: 'integer' },
            missing: { type: 'integer' },
          },
        },
      },
    },
    evidence: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['originalStatement', 'extractedRequirement', 'evidence'],
        properties: {
          originalStatement: {
            type: 'string',
            description: 'Verbatim quote or statement from the client request or response.',
          },
          extractedRequirement: {
            type: 'string',
            description: 'The requirement or gap derived from that statement.',
          },
          evidence: {
            type: 'string',
            description: 'Short explanation of how the original statement supports this requirement.',
          },
        },
      },
    },
    checklist: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['requirement', 'status', 'explanation'],
        properties: {
          requirement: { type: 'string' },
          status: {
            type: 'string',
            enum: ['Confirmed', 'To Be Confirmed'],
          },
          explanation: { type: 'string' },
        },
      },
    },
    questions: {
      type: 'array',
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
    projectBrief: {
      type: 'object',
      additionalProperties: false,
      required: [
        'projectOverview',
        'objectives',
        'confirmedScope',
        'pendingDecisions',
        'keyRequirements',
        'constraints',
        'timelineAndDeliverables',
      ],
      properties: {
        projectOverview: { type: 'string' },
        objectives: { type: 'array', items: { type: 'string' } },
        confirmedScope: { type: 'array', items: { type: 'string' } },
        pendingDecisions: { type: 'array', items: { type: 'string' } },
        keyRequirements: { type: 'array', items: { type: 'string' } },
        constraints: { type: 'array', items: { type: 'string' } },
        timelineAndDeliverables: { type: 'array', items: { type: 'string' } },
      },
    },
  },
};

function asStringArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throw new InvalidAIResponseError(`Expected "${fieldName}" to be an array.`);
  }
  const seen = new Set();
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => {
      if (!item) return false;
      const key = item.replace(/\s+/g, ' ').toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function asNonEmptyString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

export function validateAndNormalizeAnalysis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new InvalidAIResponseError('Analysis output must be a JSON object.');
  }

  const { overview, evidence, checklist, questions, projectBrief } = raw;

  if (!overview || typeof overview !== 'object') {
    throw new InvalidAIResponseError('Missing "overview" section in AI response.');
  }

  const confirmed = asStringArray(overview.confirmed, 'overview.confirmed');
  const unclear = asStringArray(overview.unclear, 'overview.unclear');
  const missing = asStringArray(overview.missing, 'overview.missing');

  if (!Array.isArray(evidence)) {
    throw new InvalidAIResponseError('Missing "evidence" array in AI response.');
  }
  const normalizedEvidence = evidence
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      originalStatement: asNonEmptyString(item.originalStatement),
      extractedRequirement: asNonEmptyString(item.extractedRequirement),
      evidence: asNonEmptyString(item.evidence),
    }))
    .filter((item) => item.originalStatement && item.extractedRequirement);

  if (!Array.isArray(checklist)) {
    throw new InvalidAIResponseError('Missing "checklist" array in AI response.');
  }
  const seenChecklist = new Set();
  const normalizedChecklist = checklist
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      requirement: asNonEmptyString(item.requirement),
      status: item.status === 'Confirmed' ? 'Confirmed' : 'To Be Confirmed',
      explanation: asNonEmptyString(item.explanation),
    }))
    .filter((item) => {
      if (!item.requirement) return false;
      const key = item.requirement.replace(/\s+/g, ' ').toLowerCase();
      if (seenChecklist.has(key)) return false;
      seenChecklist.add(key);
      return true;
    });

  if (!Array.isArray(questions)) {
    throw new InvalidAIResponseError('Missing "questions" array in AI response.');
  }
  const seenQuestions = new Set();
  const normalizedQuestions = questions
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      question: asNonEmptyString(item.question),
      reason: asNonEmptyString(item.reason),
    }))
    .filter((item) => {
      if (!item.question) return false;
      const key = item.question.replace(/\s+/g, ' ').toLowerCase();
      if (seenQuestions.has(key)) return false;
      seenQuestions.add(key);
      return true;
    });

  if (!projectBrief || typeof projectBrief !== 'object') {
    throw new InvalidAIResponseError('Missing "projectBrief" section in AI response.');
  }

  const normalizedProjectBrief = {
    projectOverview: asNonEmptyString(projectBrief.projectOverview),
    objectives: asStringArray(projectBrief.objectives, 'projectBrief.objectives'),
    confirmedScope: asStringArray(projectBrief.confirmedScope, 'projectBrief.confirmedScope'),
    pendingDecisions: asStringArray(projectBrief.pendingDecisions, 'projectBrief.pendingDecisions'),
    keyRequirements: asStringArray(projectBrief.keyRequirements, 'projectBrief.keyRequirements'),
    constraints: asStringArray(projectBrief.constraints, 'projectBrief.constraints'),
    timelineAndDeliverables: asStringArray(
      projectBrief.timelineAndDeliverables,
      'projectBrief.timelineAndDeliverables',
    ),
  };

  if (!normalizedProjectBrief.projectOverview) {
    throw new InvalidAIResponseError('Project brief overview cannot be empty.');
  }

  return {
    overview: {
      confirmed,
      unclear,
      missing,
      counts: {
        confirmed: confirmed.length,
        unclear: unclear.length,
        missing: missing.length,
      },
    },
    evidence: normalizedEvidence,
    checklist: normalizedChecklist,
    questions: normalizedQuestions,
    projectBrief: normalizedProjectBrief,
  };
}
