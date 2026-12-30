export const REQUIREMENT_CATEGORIES = [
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

function createId() {
  return globalThis.crypto?.randomUUID?.() || `checklist-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeRequirement(requirement) {
  return requirement.trim().replace(/\s+/g, ' ').toLowerCase();
}

function createAIItem(item) {
  return {
    id: createId(),
    source: 'ai',
    originalRequirement: item.requirement,
    originalStatus: item.status,
    requirement: item.requirement,
    status: item.status,
    explanation: item.explanation || '',
    sourceTurn: item.source || 'Request v1',
    quote: item.quote || '',
    category: item.category || 'Other',
    textEdited: false,
    statusEdited: false,
    removed: false,
  };
}

export function createChecklistItems(items = []) {
  return items.map(createAIItem);
}

export function createManualChecklistItem({ title, category, status }) {
  return {
    id: createId(),
    source: 'manual',
    originalRequirement: title,
    originalStatus: status,
    requirement: title,
    status,
    explanation: '',
    sourceTurn: 'Added by you',
    quote: '',
    category,
    textEdited: false,
    statusEdited: false,
    removed: false,
  };
}

export function reconcileChecklistItems(existingItems = [], incomingItems = []) {
  const previousAI = existingItems.filter((item) => item.source !== 'manual');
  const usedIds = new Set();
  const reconciled = incomingItems.map((incoming) => {
    const key = normalizeRequirement(incoming.requirement);
    const previous = previousAI.find(
      (item) =>
        !usedIds.has(item.id) &&
        normalizeRequirement(item.originalRequirement || item.requirement) === key,
    );

    if (!previous) {
      const newItem = createAIItem(incoming);
      usedIds.add(newItem.id);
      return newItem;
    }

    usedIds.add(previous.id);
    return {
      ...previous,
      originalRequirement: incoming.requirement,
      originalStatus: incoming.status,
      requirement: previous.textEdited ? previous.requirement : incoming.requirement,
      status: previous.statusEdited ? previous.status : incoming.status,
      explanation: incoming.explanation || '',
      sourceTurn: incoming.source || previous.sourceTurn,
      quote: incoming.quote || previous.quote,
      category: incoming.category || previous.category,
    };
  });

  const preservedItems = existingItems.filter(
    (item) =>
      item.source === 'manual' ||
      (!usedIds.has(item.id) && (item.removed || item.textEdited || item.statusEdited)),
  );

  return [...reconciled, ...preservedItems];
}

export function updateChecklistItem(items, id, changes) {
  return items.map((item) => {
    if (item.id !== id || item.removed) return item;
    const updated = { ...item, ...changes };
    if (Object.hasOwn(changes, 'requirement')) {
      updated.textEdited = true;
    }
    if (Object.hasOwn(changes, 'status')) {
      updated.statusEdited = true;
    }
    return updated;
  });
}

export function setChecklistItemRemoved(items, id, removed) {
  return items.map((item) => (item.id === id ? { ...item, removed } : item));
}
