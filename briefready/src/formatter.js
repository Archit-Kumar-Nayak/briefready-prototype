export function getPrioritisedQuestions(items) {
  const openItems = items.filter((i) => i.status === 'Unclear' || i.status === 'Missing');
  const blocking = openItems.filter((i) => i.blocking);
  const nonBlocking = openItems.filter((i) => !i.blocking);
  return [...blocking, ...nonBlocking];
}

export function buildClientMessage(items) {
  const questions = getPrioritisedQuestions(items);
  if (questions.length === 0) {
    return 'Thanks for sharing the details! Everything looks clear and ready to start.';
  }

  const lines = [
    'Hi, thanks for reaching out! Before I put together a quote and timeline, could you clarify a few quick points?',
    '',
  ];

  questions.forEach((item, idx) => {
    const tag = item.blocking ? '[Blocking] ' : '';
    lines.push(`${idx + 1}. ${tag}${item.question}`);
  });

  lines.push('', 'Once these are confirmed, I can send over the final plan. Thanks!');
  return lines.join('\n');
}

export function exportBrief(analysis, options = {}) {
  const {
    mode = 'freelancer',
    format = 'markdown',
    teamMeta = { decisionOwner: '', approvedBy: '', signOff: 'Pending' },
  } = options;

  const isMd = format === 'markdown';
  const h1 = isMd ? '# ' : '';
  const h2 = isMd ? '## ' : '';
  const bullet = '- ';

  const lines = [
    `${h1}Project Brief`,
    `Readiness: ${analysis.readinessScore}% (${analysis.summary.confirmed}/${analysis.summary.total} confirmed — completeness, not quality)`,
    '',
  ];

  const sections = [
    'Project Goals',
    'Scope and Deliverables',
    'Timeline and Constraints',
    'Roles and Responsibilities',
  ];

  sections.forEach((section) => {
    const sectionItems = analysis.items.filter((i) => i.section === section);
    if (!sectionItems.length) return;
    lines.push(`${h2}${section}`);
    sectionItems.forEach((item) => {
      const quote = item.sourcePhrase ? ` (Source: "${item.sourcePhrase}")` : '';
      lines.push(`${bullet}${item.label}: ${item.value} [${item.status}]${quote}`);
    });
    lines.push('');
  });

  if (mode === 'team') {
    lines.push(`${h2}Team Sign-off`);
    lines.push(`${bullet}Decision owner: ${teamMeta.decisionOwner || 'To be confirmed'}`);
    lines.push(`${bullet}Approved by: ${teamMeta.approvedBy || 'To be confirmed'}`);
    lines.push(`${bullet}Sign-off status: ${teamMeta.signOff || 'Pending'}`);
    lines.push('');
  }

  const questions = getPrioritisedQuestions(analysis.items);
  lines.push(`${h2}Open Questions`);
  if (questions.length === 0) {
    lines.push(`${bullet}None — all checklist items confirmed.`);
  } else {
    questions.forEach((q, idx) => {
      const tag = q.blocking ? '[Blocking] ' : '';
      lines.push(`${idx + 1}. ${tag}${q.question}`);
    });
  }

  return lines.join('\n');
}
