const STATEMENT_SPLIT = /(?<=[.!?])\s+|\n+/;

function unique(items) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function splitStatements(text) {
  return unique(text.split(STATEMENT_SPLIT).filter((item) => item.length > 8));
}

function sentenceIsUnclear(sentence) {
  return /\b(maybe|perhaps|could|should|unsure|tbd|not sure|unclear|depending|if possible)\b/i.test(sentence);
}

function extractQuestions(text) {
  const questions = splitStatements(text).filter((sentence) =>
    sentenceIsUnclear(sentence) || /\b(what|which|who|how|when|where)\b/i.test(sentence),
  );

  if (!questions.length) {
    return [
      'Please confirm the primary goal and target audience.',
      'Please confirm the expected timeline and final deliverables.',
      'Please confirm any technical constraints or integrations.',
    ];
  }

  return questions.map((question) => {
    if (question.endsWith('?')) return question;
    return `Please clarify: ${question.replace(/[.]$/, '')}?`;
  });
}

function extractConfirmed(text) {
  const statements = splitStatements(text).filter((sentence) => !sentenceIsUnclear(sentence));
  return statements.slice(0, 8).map((sentence) => sentence.replace(/[.!]$/, '') + '.');
}

function extractMissing(text) {
  const missing = [];
  const checks = [
    [/\b(login|auth|account|sign in|registration)\b/i, 'Authentication and account requirements'],
    [/\btimeline|\bdeadline|\bdays?\b|\bweeks?\b/i, 'Timeline and delivery milestones'],
    [/\badmin|dashboard|permission|role\b/i, 'Admin roles and permissions'],
    [/\bmobile|responsive|tablet\b/i, 'Responsive device requirements'],
    [/\bhost|deploy|domain|server\b/i, 'Hosting and deployment requirements'],
  ];

  checks.forEach(([pattern, label]) => {
    if (!pattern.test(text)) missing.push(label);
  });

  return missing;
}

function extractChecklist(text) {
  return splitStatements(text).slice(0, 8).map((statement) => ({
    label: statement.replace(/[.!]$/, ''),
    status: sentenceIsUnclear(statement) ? 'To Be Confirmed' : 'Confirmed',
  }));
}

export function analyzeRequest(text) {
  const statements = splitStatements(text);
  const confirmed = extractConfirmed(text);
  const unclear = statements
    .filter(sentenceIsUnclear)
    .map((sentence) => sentence.replace(/[.!]$/, '') + '.');
  const missing = extractMissing(text);

  return {
    confirmed,
    unclear,
    missing,
    evidence: statements.slice(0, 10).map((statement) => ({
      original: statement,
      requirement: statementIsAmbiguous(statement)
        ? `Clarification needed: ${statement.replace(/[.!?]$/, '')}.`
        : statement.replace(/[.!]$/, '') + '.',
    })),
    checklist: extractChecklist(text),
    questions: extractQuestions(text),
    brief: {
      overview: text.trim(),
      objectives: confirmed.slice(0, 4),
      confirmedScope: confirmed,
      pendingDecisions: unclear.length ? unclear : missing,
      keyRequirements: statements.slice(0, 6),
      constraints: missing,
      timeline: 'Timeline and delivery milestones are pending client confirmation.',
    },
  };
}

function statementIsAmbiguous(statement) {
  return sentenceIsUnclear(statement);
}

export function applyClientAnswers(analysis, answerText) {
  const answer = answerText.trim();
  if (!answer) return analysis;

  const lowerAnswer = answer.toLowerCase();
  const answeredQuestions = analysis.questions.filter((question) =>
    lowerAnswer.split(/\s+/).some((word) => word.length > 5 && question.toLowerCase().includes(word)),
  );

  let remainingQuestions = analysis.questions.filter((question) => !answeredQuestions.includes(question));
  const answerStatements = splitStatements(answer);

  if (remainingQuestions.length === 0) {
    remainingQuestions = ['Please confirm whether the provided details cover all remaining project requirements.'];
  }

  const confirmed = unique([
    ...analysis.confirmed,
    ...answerStatements.map((statement) => statement.replace(/[.!]$/, '') + '.'),
  ]);
  const unclear = analysis.unclear.filter((item) =>
    !answeredQuestions.some((question) => question.toLowerCase().includes(item.toLowerCase().slice(0, 12))),
  );
  const missing = analysis.missing.filter((item) =>
    !answerStatements.some((statement) => statement.toLowerCase().includes(item.toLowerCase().split(' ')[0])),
  );
  const evidence = [
    ...analysis.evidence,
    ...answerStatements.map((statement) => ({
      original: statement,
      requirement: `Client clarification: ${statement.replace(/[.!]$/, '')}.`,
    })),
  ];
  const checklist = analysis.checklist.map((item) =>
    answerStatements.some(() => lowerAnswer.includes(item.label.toLowerCase().slice(0, 12)))
      ? { ...item, status: 'Confirmed' }
      : item,
  );

  return {
    confirmed,
    unclear,
    missing,
    evidence,
    checklist:
      answerStatements.length && checklist.length
        ? [
            ...checklist,
            ...answerStatements.map((statement) => ({
              label: statement.replace(/[.!]$/, ''),
              status: 'Confirmed',
            })),
          ]
        : checklist,
    questions: remainingQuestions,
    brief: {
      ...analysis.brief,
      confirmedScope: confirmed,
      pendingDecisions: [...unclear, ...missing],
      keyRequirements: unique([...analysis.brief.keyRequirements, ...answerStatements]),
      constraints: missing,
      timeline: analysis.brief.timeline,
    },
  };
}
