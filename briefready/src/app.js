import { analyseRequest, applyClientReply, assignReplyToItem } from './extractor.js';
import { buildClientMessage, exportBrief } from './formatter.js';

const BRIEF_SECTIONS = [
  'Project Goals',
  'Scope and Deliverables',
  'Timeline and Constraints',
  'Roles and Responsibilities',
];

const PROJECT_PRESETS = {
  general: {},
  mobile: {
    pages_or_screens: {
      label: 'App screens & flows',
      question: 'Which core app screens and user flows are needed (e.g., onboarding, feed, profile)?',
    },
    devices_or_platform: {
      label: 'iOS / Android target',
      question: 'Is this iOS, Android, or cross-platform, and what minimum OS versions are required?',
    },
    definition_of_done: {
      label: 'App store & QA criteria',
      question: 'Does "done" include App Store / Play Store submission or just a tested build?',
    },
  },
  ecommerce: {
    pages_or_screens: {
      label: 'Storefront & checkout pages',
      question: 'Which storefront pages are needed (catalog, product detail, cart, checkout)?',
    },
    features: {
      label: 'Payments, cart & shipping',
      question: 'Which payment gateways, shipping rules, and tax/inventory features are required?',
    },
    content_provider: {
      label: 'Product catalog & copy',
      question: 'Who will provide product SKUs, photos, pricing, and descriptions?',
    },
  },
};

const state = {
  mode: 'freelancer',
  rawRequest: '',
  baseChecklist: [],
  checklist: [],
  vagueTerms: [],
  analysis: null,
  highlightedPhrase: null,
  lastUpdatedIds: new Set(),
};

const modeButtons = document.querySelectorAll('.mode-btn');
const themeSelect = document.getElementById('theme-select');
const presetSelect = document.getElementById('preset-select');
const requestInput = document.getElementById('request-input');
const analyseBtn = document.getElementById('analyse-btn');
const clearBtn = document.getElementById('clear-btn');
const sourceView = document.getElementById('source-view');
const sourceText = document.getElementById('source-text');
const readinessBadge = document.getElementById('readiness-badge');
const reviewPlaceholder = document.getElementById('review-placeholder');
const reviewSummary = document.getElementById('review-summary');
const reviewList = document.getElementById('review-list');
const briefContainer = document.getElementById('brief-container');
const briefSections = document.getElementById('brief-sections');
const teamMetaBox = document.getElementById('team-meta');
const teamOwnerInput = document.getElementById('team-owner');
const teamApproverInput = document.getElementById('team-approver');
const teamSignoffSelect = document.getElementById('team-signoff');
const copyBriefBtn = document.getElementById('copy-brief-btn');
const downloadMdBtn = document.getElementById('download-md-btn');
const downloadTxtBtn = document.getElementById('download-txt-btn');
const printBriefBtn = document.getElementById('print-brief-btn');
const questionsContainer = document.getElementById('questions-container');
const clientMessageArea = document.getElementById('client-message');
const copyMsgBtn = document.getElementById('copy-msg-btn');
const examplesList = document.getElementById('examples-list');
const replyContainer = document.getElementById('reply-container');
const replyInput = document.getElementById('reply-input');
const applyReplyBtn = document.getElementById('apply-reply-btn');
const replyStatus = document.getElementById('reply-status');
const manualAssignBox = document.getElementById('manual-assign-box');
const manualAssignSelect = document.getElementById('manual-assign-select');
const manualAssignBtn = document.getElementById('manual-assign-btn');

async function loadData() {
  const [checklistRes, vagueRes, examplesRes] = await Promise.all([
    fetch('./data/checklist.json'),
    fetch('./data/vague-terms.json'),
    fetch('./data/examples.json'),
  ]);
  state.baseChecklist = await checklistRes.json();
  state.checklist = applyPreset(state.baseChecklist, presetSelect.value);
  state.vagueTerms = await vagueRes.json();
  const examples = await examplesRes.json();
  renderExamples(examples);
}

function renderExamples(examples) {
  examplesList.replaceChildren();
  examples.forEach((ex) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'example-btn';
    btn.textContent = ex.title;
    btn.addEventListener('click', () => {
      requestInput.value = ex.text;
      analyseBtn.click();
    });
    examplesList.appendChild(btn);
  });
}

function setMode(nextMode) {
  state.mode = nextMode;
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === nextMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  teamMetaBox.hidden = nextMode !== 'team';
}

function renderSourceText(text, highlightPhrase) {
  sourceText.replaceChildren();
  if (!highlightPhrase) {
    sourceText.textContent = text;
    return;
  }

  const lowerText = text.toLowerCase();
  const lowerPhrase = highlightPhrase.toLowerCase();
  const index = lowerText.indexOf(lowerPhrase);

  if (index === -1) {
    sourceText.textContent = text;
    return;
  }

  const before = text.slice(0, index);
  const match = text.slice(index, index + highlightPhrase.length);
  const after = text.slice(index + highlightPhrase.length);

  if (before) sourceText.appendChild(document.createTextNode(before));
  const mark = document.createElement('mark');
  mark.className = 'source-highlight';
  mark.textContent = match;
  sourceText.appendChild(mark);
  if (after) sourceText.appendChild(document.createTextNode(after));
}

function renderReview(analysis) {
  readinessBadge.textContent = `Readiness: ${analysis.readinessScore}% (completeness, not quality)`;
  reviewSummary.textContent = `${analysis.summary.confirmed} Confirmed · ${analysis.summary.unclear} Unclear · ${analysis.summary.missing} Missing`;

  reviewList.replaceChildren();
  analysis.items.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'review-item';
    if (item.sourcePhrase) {
      card.classList.add('is-clickable');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Highlight source for ${item.label}`);
      const triggerHighlight = () => {
        state.highlightedPhrase = item.sourcePhrase;
        renderSourceText(state.rawRequest, state.highlightedPhrase);
      };
      card.addEventListener('click', triggerHighlight);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerHighlight();
        }
      });
    }

    const header = document.createElement('div');
    header.className = 'review-item-header';

    const title = document.createElement('span');
    title.className = 'review-item-title';
    title.textContent = item.label;

    const badge = document.createElement('span');
    badge.className = `status-badge status-${item.status.toLowerCase()}`;
    badge.textContent = item.status;

    const badges = document.createElement('div');
    badges.className = 'review-badges';
    if (state.lastUpdatedIds.has(item.id)) {
      const updatedBadge = document.createElement('span');
      updatedBadge.className = 'status-badge status-updated';
      updatedBadge.textContent = 'Updated';
      badges.appendChild(updatedBadge);
    }
    badges.appendChild(badge);

    header.append(title, badges);
    card.appendChild(header);

    const quote = document.createElement('p');
    quote.className = 'review-quote';
    if (item.sourcePhrase) {
      quote.textContent =
        item.status === 'Unclear'
          ? `Vague term flagged: "${item.sourcePhrase}"`
          : `Matched: "${item.sourcePhrase}"`;
    } else {
      quote.textContent = 'Not stated in request';
    }
    card.appendChild(quote);

    if (item.riskNote) {
      const risk = document.createElement('p');
      risk.className = 'review-risk';
      risk.textContent = `Risk: ${item.riskNote}`;
      card.appendChild(risk);
    }

    reviewList.appendChild(card);
  });

  reviewPlaceholder.hidden = true;
  reviewSummary.hidden = false;
  reviewList.hidden = false;
}

function renderBrief(analysis) {
  briefSections.replaceChildren();

  BRIEF_SECTIONS.forEach((sectionName) => {
    const sectionItems = analysis.items.filter((i) => i.section === sectionName);
    if (!sectionItems.length) return;

    const box = document.createElement('div');
    box.className = 'brief-section';

    const heading = document.createElement('h4');
    heading.textContent = sectionName;
    box.appendChild(heading);

    sectionItems.forEach((item) => {
      const field = document.createElement('div');
      field.className = 'brief-field';

      const label = document.createElement('label');
      label.setAttribute('for', `brief-${item.id}`);
      label.textContent = `${item.label} (${item.status})`;

      const input = document.createElement('input');
      input.type = 'text';
      input.id = `brief-${item.id}`;
      input.value = item.value;
      input.addEventListener('input', (e) => {
        item.value = e.target.value;
      });

      field.append(label, input);
      box.appendChild(field);
    });

    briefSections.appendChild(box);
  });

  teamMetaBox.hidden = state.mode !== 'team';
  briefContainer.hidden = false;
  clientMessageArea.value = buildClientMessage(analysis.items);
  questionsContainer.hidden = false;
  replyContainer.hidden = false;
  refreshManualAssignOptions(analysis.items);
}

function refreshManualAssignOptions(items) {
  const openItems = items.filter((i) => i.status !== 'Confirmed');
  manualAssignSelect.replaceChildren();
  openItems.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = `${item.label} (${item.status})`;
    manualAssignSelect.appendChild(opt);
  });
  manualAssignBox.hidden = openItems.length === 0;
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

analyseBtn.addEventListener('click', () => {
  const text = requestInput.value.trim();
  state.rawRequest = text;
  state.highlightedPhrase = null;

  if (!text) {
    sourceView.hidden = true;
    sourceText.textContent = '';
    reviewPlaceholder.hidden = false;
    reviewSummary.hidden = true;
    reviewList.hidden = true;
    briefContainer.hidden = true;
    questionsContainer.hidden = true;
    replyContainer.hidden = true;
    readinessBadge.textContent = 'Readiness: —';
    return;
  }

  renderSourceText(text, null);
  sourceView.hidden = false;

  const analysis = analyseRequest(text, state.checklist, state.vagueTerms);
  state.analysis = analysis;
  renderReview(analysis);
  renderBrief(analysis);
});

clearBtn.addEventListener('click', () => {
  requestInput.value = '';
  state.rawRequest = '';
  state.analysis = null;
  state.highlightedPhrase = null;
  sourceText.textContent = '';
  sourceView.hidden = true;
  reviewPlaceholder.hidden = false;
  reviewSummary.hidden = true;
  reviewList.hidden = true;
  briefContainer.hidden = true;
  questionsContainer.hidden = true;
  replyContainer.hidden = true;
  replyInput.value = '';
  replyStatus.textContent = '';
  readinessBadge.textContent = 'Readiness: —';
});

applyReplyBtn.addEventListener('click', () => {
  if (!state.analysis) return;
  const replyText = replyInput.value.trim();
  if (!replyText) return;

  const { analysis, updatedIds } = applyClientReply(
    state.analysis,
    replyText,
    state.checklist,
    state.vagueTerms
  );
  state.analysis = analysis;
  state.lastUpdatedIds = new Set(updatedIds);
  renderReview(analysis);
  renderBrief(analysis);

  if (updatedIds.length > 0) {
    replyStatus.textContent = `+${updatedIds.length} newly confirmed — brief updated.`;
    replyInput.value = '';
  } else {
    replyStatus.textContent = 'No automatic match found. Use "Assign reply to an open item" below.';
  }
});

manualAssignBtn.addEventListener('click', () => {
  if (!state.analysis) return;
  const replyText = replyInput.value.trim();
  const itemId = manualAssignSelect.value;
  if (!replyText || !itemId) return;

  state.analysis = assignReplyToItem(state.analysis, itemId, replyText);
  state.lastUpdatedIds = new Set([itemId]);
  renderReview(state.analysis);
  renderBrief(state.analysis);
  replyStatus.textContent = '+1 newly confirmed — manually assigned and updated brief.';
  replyInput.value = '';
});

function getTeamMeta() {
  return {
    decisionOwner: teamOwnerInput.value.trim(),
    approvedBy: teamApproverInput.value.trim(),
    signOff: teamSignoffSelect.value,
  };
}

function downloadFile(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

copyBriefBtn.addEventListener('click', async () => {
  if (!state.analysis) return;
  const text = exportBrief(state.analysis, { mode: state.mode, format: 'markdown', teamMeta: getTeamMeta() });
  await navigator.clipboard.writeText(text);
  copyBriefBtn.textContent = 'Copied!';
  setTimeout(() => { copyBriefBtn.textContent = 'Copy Brief'; }, 1500);
});

downloadMdBtn.addEventListener('click', () => {
  if (!state.analysis) return;
  const text = exportBrief(state.analysis, { mode: state.mode, format: 'markdown', teamMeta: getTeamMeta() });
  downloadFile(text, 'briefready-brief.md');
});

downloadTxtBtn.addEventListener('click', () => {
  if (!state.analysis) return;
  const text = exportBrief(state.analysis, { mode: state.mode, format: 'text', teamMeta: getTeamMeta() });
  downloadFile(text, 'briefready-brief.txt');
});

printBriefBtn.addEventListener('click', () => {
  if (!state.analysis) return;
  window.print();
});

copyMsgBtn.addEventListener('click', async () => {
  if (!clientMessageArea.value) return;
  await navigator.clipboard.writeText(clientMessageArea.value);
  copyMsgBtn.textContent = 'Copied!';
  setTimeout(() => { copyMsgBtn.textContent = 'Copy Message'; }, 1500);
});

function applyPreset(baseChecklist, presetKey) {
  const overrides = PROJECT_PRESETS[presetKey] || {};
  return baseChecklist.map((item) => (overrides[item.id] ? { ...item, ...overrides[item.id] } : item));
}

presetSelect.addEventListener('change', () => {
  state.checklist = applyPreset(state.baseChecklist, presetSelect.value);
  if (state.rawRequest) {
    state.lastUpdatedIds = new Set();
    const analysis = analyseRequest(state.rawRequest, state.checklist, state.vagueTerms);
    state.analysis = analysis;
    renderReview(analysis);
    renderBrief(analysis);
  }
});

themeSelect.addEventListener('change', () => {
  document.documentElement.dataset.theme = themeSelect.value;
});

document.documentElement.dataset.theme = themeSelect.value;

loadData().catch((err) => {
  console.error('Failed to load BriefReady data files:', err);
});
