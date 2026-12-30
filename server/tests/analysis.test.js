import assert from 'node:assert/strict';
import test from 'node:test';
import { InvalidAIResponseError } from '../src/errors/AppError.js';
import { validateAndNormalizeAnalysis } from '../src/schema/briefSchema.js';

const sourceTurns = [
  {
    source: 'Request v1',
    text: 'Build a bakery website that shows our menu and opening hours. Ready by June 30.',
  },
];

function analysisInput() {
  return {
    requirements: [
      {
        requirement: 'Show the bakery menu',
        status: 'Confirmed',
        source: 'Request v1',
        quote: 'shows our menu',
        category: 'Content',
        rationale: '',
        statusReason: '',
      },
      {
        requirement: 'Confirm the year for the June 30 deadline',
        status: 'Missing',
        source: 'Request v1',
        quote: 'Ready by June 30.',
        category: 'Timeline',
        rationale: 'Required to deliver the project against the requested deadline.',
        statusReason: '',
      },
      {
        requirement: 'Online ordering',
        status: 'Suggested / Unconfirmed',
        source: 'Suggested / Unconfirmed',
        quote: '',
        category: 'Feature',
        rationale: 'Optional feature idea.',
        statusReason: '',
      },
    ],
    questions: [{ question: 'Which year is June 30?', reason: 'The date has no year.' }],
  };
}

test('validation only confirms exact quotes and keeps suggestions out of missing scope', () => {
  const result = validateAndNormalizeAnalysis(analysisInput(), { sourceTurns });

  assert.deepEqual(result.overview.confirmed, ['Show the bakery menu']);
  assert.deepEqual(result.overview.missing, ['Confirm the year for the June 30 deadline']);
  assert.deepEqual(result.overview.suggested, ['Online ordering']);
  assert.equal(result.projectBrief.confirmedScope.includes('Online ordering'), false);
  assert.equal(result.projectBrief.pendingDecisions.includes('Missing: Online ordering'), false);
  assert.equal(result.evidence[0].originalStatement, 'shows our menu');
  assert.equal(result.evidence[0].source, 'Request v1');
  assert.equal(result.checklist[0].status, 'Confirmed');
  assert.equal(result.checklist[0].quote, 'shows our menu');
});

test('unsupported confirmed and unanchored missing items are filtered out', () => {
  const input = analysisInput();
  input.requirements.push(
    {
      requirement: 'Add a customer login portal',
      status: 'Confirmed',
      source: 'Request v1',
      quote: 'customer login portal',
      category: 'Feature',
      rationale: '',
      statusReason: '',
    },
    {
      requirement: 'Choose a hosting provider',
      status: 'Missing',
      source: 'Request v1',
      quote: 'choose a hosting provider',
      category: 'Technical',
      rationale: 'A provider is needed.',
      statusReason: '',
    },
    {
      requirement: 'Add online ordering',
      status: 'Missing',
      source: 'Request v1',
      quote: 'shows our menu',
      category: 'Feature',
      rationale: 'Online orders are often useful for bakeries.',
      statusReason: '',
    },
  );

  const result = validateAndNormalizeAnalysis(input, { sourceTurns });

  assert.equal(result.requirements.some((item) => item.requirement.includes('login')), false);
  assert.equal(result.overview.missing.some((item) => item.includes('hosting')), false);
  assert.equal(result.overview.missing.some((item) => item.includes('online ordering')), false);
});

test('a confirmed requirement is only downgraded by a justified quote from the latest reply', () => {
  const initial = validateAndNormalizeAnalysis(analysisInput(), { sourceTurns });
  const replyTurns = [
    ...sourceTurns,
    { source: 'Client Reply v2', text: 'Actually, do not show the menu online.' },
  ];
  const update = {
    requirements: [
      {
        requirement: 'Show the bakery menu',
        status: 'Unclear',
        source: 'Client Reply v2',
        quote: 'do not show the menu online',
        category: 'Content',
        rationale: '',
        statusReason: '',
      },
    ],
    questions: [],
  };

  const preserved = validateAndNormalizeAnalysis(update, {
    sourceTurns: replyTurns,
    previousAnalysis: initial,
    latestSource: 'Client Reply v2',
  });
  assert.deepEqual(preserved.overview.confirmed, ['Show the bakery menu']);

  update.requirements[0].statusReason = 'The latest reply directly conflicts with the original menu request.';
  const downgraded = validateAndNormalizeAnalysis(update, {
    sourceTurns: replyTurns,
    previousAnalysis: initial,
    latestSource: 'Client Reply v2',
  });
  assert.deepEqual(downgraded.overview.unclear, ['Show the bakery menu']);
  assert.equal(downgraded.evidence[0].source, 'Client Reply v2');
});

test('malformed structured output is rejected', () => {
  assert.throws(() => validateAndNormalizeAnalysis(null), InvalidAIResponseError);
  assert.throws(() => validateAndNormalizeAnalysis({}), InvalidAIResponseError);
  assert.throws(
    () => validateAndNormalizeAnalysis({ requirements: [], questions: {} }),
    InvalidAIResponseError,
  );
});
