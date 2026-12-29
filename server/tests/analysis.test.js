import assert from 'node:assert/strict';
import test from 'node:test';
import { InvalidAIResponseError } from '../src/errors/AppError.js';
import { validateAndNormalizeAnalysis } from '../src/schema/briefSchema.js';

test('validateAndNormalizeAnalysis recomputes counts accurately and normalizes statuses', () => {
  const input = {
    overview: {
      confirmed: ['Mobile-first web redesign', 'Client portal login'],
      unclear: ['Exact launch date in Q3'],
      missing: ['Target budget', 'Hosting provider'],
      counts: { confirmed: 99, unclear: 99, missing: 99 },
    },
    evidence: [
      {
        originalStatement: 'Need a redesign before Q3, mobile-first',
        extractedRequirement: 'Mobile-first redesign',
        evidence: 'Explicitly requested mobile-first approach.',
      },
    ],
    checklist: [
      {
        requirement: 'Mobile-first responsive layout',
        status: 'Confirmed',
        explanation: 'Explicitly stated by client.',
      },
      {
        requirement: 'Launch deadline',
        status: 'Pending', // non-enum value should normalize safely
        explanation: 'Q3 is too broad.',
      },
    ],
    questions: [
      {
        question: 'What exact target date in Q3 are you aiming for?',
        reason: 'Needed to plan milestones.',
      },
    ],
    projectBrief: {
      projectOverview: 'A mobile-first website redesign with a client portal.',
      objectives: ['Modernize web presence'],
      confirmedScope: ['Mobile-first redesign'],
      pendingDecisions: ['Q3 launch date'],
      keyRequirements: ['Responsive UI'],
      constraints: [],
      timelineAndDeliverables: ['Target Q3 (exact date pending)'],
    },
  };

  const result = validateAndNormalizeAnalysis(input);

  assert.deepEqual(result.overview.counts, {
    confirmed: 2,
    unclear: 1,
    missing: 2,
  });
  assert.equal(result.checklist[0].status, 'Confirmed');
  assert.equal(result.checklist[1].status, 'To Be Confirmed');
  assert.equal(result.evidence.length, 1);
  assert.equal(result.questions.length, 1);
  assert.equal(result.projectBrief.projectOverview, 'A mobile-first website redesign with a client portal.');
});

test('validateAndNormalizeAnalysis rejects malformed payloads safely', () => {
  assert.throws(() => validateAndNormalizeAnalysis(null), InvalidAIResponseError);
  assert.throws(() => validateAndNormalizeAnalysis({}), InvalidAIResponseError);
  assert.throws(
    () =>
      validateAndNormalizeAnalysis({
        overview: { confirmed: [], unclear: [], missing: [], counts: {} },
        evidence: [],
        checklist: [],
        questions: [],
        projectBrief: {
          projectOverview: '',
          objectives: [],
          confirmedScope: [],
          pendingDecisions: [],
          keyRequirements: [],
          constraints: [],
          timelineAndDeliverables: [],
        },
      }),
    InvalidAIResponseError,
  );
});
