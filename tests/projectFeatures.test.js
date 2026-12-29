import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createChecklistItems,
  createManualChecklistItem,
  reconcileChecklistItems,
  setChecklistItemRemoved,
  updateChecklistItem,
} from '../src/services/checklistState.js';
import {
  createProjectBriefPdf,
  formatProjectBrief,
} from '../src/services/projectBriefExport.js';
import {
  loadProjectHistory,
  saveProjectHistory,
} from '../src/services/projectHistory.js';

test('checklist reconciliation preserves user edits, archived items, and manual requirements', () => {
  const generated = createChecklistItems([
    {
      requirement: 'Confirm launch date',
      status: 'To Be Confirmed',
      explanation: 'A date is needed.',
    },
    {
      requirement: 'Select hosting',
      status: 'To Be Confirmed',
      explanation: '',
    },
  ]);
  const edited = updateChecklistItem(generated, generated[0].id, {
    requirement: 'Confirm launch date with client',
    status: 'Confirmed',
  });
  const archived = setChecklistItemRemoved(edited, generated[1].id, true);
  const manual = createManualChecklistItem('Provide tablet layout', 'Confirmed');

  const result = reconcileChecklistItems(
    [...archived, manual],
    [
      { requirement: 'Confirm launch date', status: 'To Be Confirmed', explanation: '' },
      { requirement: 'Add accessibility review', status: 'To Be Confirmed', explanation: '' },
    ],
  );

  assert.deepEqual(
    result.map(({ requirement, status, removed, source }) => ({
      requirement,
      status,
      removed,
      source,
    })),
    [
      {
        requirement: 'Confirm launch date with client',
        status: 'Confirmed',
        removed: false,
        source: 'ai',
      },
      {
        requirement: 'Add accessibility review',
        status: 'To Be Confirmed',
        removed: false,
        source: 'ai',
      },
      {
        requirement: 'Select hosting',
        status: 'To Be Confirmed',
        removed: true,
        source: 'ai',
      },
      {
        requirement: 'Provide tablet layout',
        status: 'Confirmed',
        removed: false,
        source: 'manual',
      },
    ],
  );
});

test('project history loads and saves a versioned localStorage record', () => {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  });

  try {
    assert.deepEqual(loadProjectHistory(), []);
    const projects = [{ id: 'project-1', analysis: { projectBrief: {} } }];
    saveProjectHistory(projects);
    assert.deepEqual(loadProjectHistory(), projects);
    values.set('briefready:project-history', '{invalid json');
    assert.throws(loadProjectHistory, /Could not load project history/);
  } finally {
    if (originalStorage) {
      Object.defineProperty(globalThis, 'localStorage', originalStorage);
    } else {
      delete globalThis.localStorage;
    }
  }
});

test('brief export includes all sections and creates a paginated selectable-text PDF', () => {
  const brief = {
    projectOverview: 'A long-form project overview.',
    objectives: ['Improve onboarding'],
    confirmedScope: ['Responsive website'],
    pendingDecisions: [],
    keyRequirements: Array.from({ length: 120 }, (_, index) => `Requirement ${index + 1}`),
    constraints: ['Use the existing brand palette'],
    timelineAndDeliverables: ['Delivery date is pending'],
  };
  const plainText = formatProjectBrief(brief);
  const pdf = createProjectBriefPdf(brief);

  for (const section of [
    'Project Overview',
    'Objectives',
    'Confirmed Scope',
    'Pending Decisions',
    'Key Requirements',
    'Constraints',
    'Timeline and Deliverables',
  ]) {
    assert.ok(plainText.includes(section));
    const encodedHeading = Buffer.from(section, 'ascii').toString('hex').toUpperCase();
    assert.ok(pdf.includes(`<${encodedHeading}>`));
  }

  assert.match(pdf, /^%PDF-1\.4/);
  assert.ok((pdf.match(/\/Type \/Page\b/g) || []).length > 1);
  assert.ok(pdf.includes(Buffer.from('Requirement 120', 'ascii').toString('hex').toUpperCase()));
  const xrefOffset = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
  assert.equal(pdf.slice(xrefOffset, xrefOffset + 4), 'xref');
  const xrefLines = pdf.slice(xrefOffset).split('\n');
  const objectCount = Number(xrefLines[1].split(' ')[1]) - 1;
  for (let index = 1; index <= objectCount; index += 1) {
    const objectOffset = Number(xrefLines[index + 2].slice(0, 10));
    assert.ok(pdf.slice(objectOffset).startsWith(`${index} 0 obj`));
  }
});
