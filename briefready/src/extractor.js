const EXTRACTION_RULES = {
  deliverable_type: [
    /\b(portfolio site|mobile app|web app|landing page|website|site|app|dashboard|e-?commerce store)\b/i,
  ],
  pages_or_screens: [
    /\b(\d+\s+(?:pages?|screens?))\b/i,
    /\b((?:a\s+)?gallery,\s*(?:an?\s+)?about\s+page(?:\s+and\s+(?:a\s+)?contact\s+form)?)\b/i,
    /\b(home\s+page|about\s+page|contact\s+page|landing\s+page|gallery)\b/i,
  ],
  features: [
    /\b(book\s+appointments(?:\s+and\s+pay\s+online)?)\b/i,
    /\b(contact\s+form|booking|pay\s+online|payments?|login|sign\s*up|search|cart|checkout)\b/i,
  ],
  content_provider: [
    /\b(I'll\s+send\s+the\s+\w+|we(?:'ll|\s+will)\s+(?:send|provide|supply)\s+[\w\s]+|client\s+(?:will\s+)?provides?\s+[\w\s]+)\b/i,
    /\b((?:copy|content|images|photos|assets)\s+(?:will\s+be\s+)?(?:provided|ready|sent)\s+by\s+[\w\s]+)\b/i,
  ],
  deadline: [
    /\b((?:live\s+)?by\s+\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December))\b/i,
    /\b((?:live\s+)?by\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?)\b/i,
    /\b(by\s+next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday)|(?:in|within)\s+(?:a|\d+)\s+(?:days?|weeks?|months?))\b/i,
    /\b((?:by\s+)?end\s+of\s+Q[1-4]|next\s+sprint|by\s+(?:EOD|EOW|EOM)|(?:this|next)\s+week)\b/i,
  ],
  budget: [
    /([₹$€£]\s?[\d,]+(?:\s?(?:k|lakh|crore))?)/i,
    /\b(\d+(?:\.\d+)?\s+(?:lakh|crore|thousand)\s+(?:rupees|inr|usd|dollars))\b/i,
    /\b((?:around|under|up\s+to|budget\s+(?:is|of))\s+[\d,]+k?)\b/i,
    /\b(\d+\s*-\s*\d+k|\d+k)\b/i,
  ],
  design_direction: [
    /\b(brand\s+guidelines|figma\s+file|style\s+guide|reference\s+sites?|match\s+our\s+current\s+site|dark\s+theme|light\s+theme|minimalist)\b/i,
  ],
  devices_or_platform: [
    /\b(iOS(?:\s+and\s+Android)?|Android|desktop(?:\s+and\s+mobile)?|mobile\s+web|cross-platform)\b/i,
  ],
  decision_maker: [
    /\b((?:our|the)\s+(?:founder|ceo|manager|team\s+lead)\s+will\s+approve(?:\s+\w+)?)\b/i,
    /\b(approved\s+by\s+[\w\s]+|[\w\s]+\s+has\s+final\s+sign-?off)\b/i,
  ],
  definition_of_done: [
    /\b(definition\s+of\s+done|complete\s+when|ready\s+to\s+launch\s+when|launched\s+and\s+tested\s+on\s+mobile|live\s+and\s+tested)\b/i,
  ],
};

function matchFirst(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return (match[1] || match[0]).trim();
    }
  }
  return null;
}

export function findVagueTerms(text, vagueTerms) {
  const flags = [];
  for (const entry of vagueTerms) {
    const regex = new RegExp(`\\b(${entry.term})\\b`, 'i');
    const match = text.match(regex);
    if (match) {
      flags.push({
        term: entry.term,
        matchedText: match[1],
        checklistId: entry.checklistId,
        risk: entry.risk,
        question: entry.question,
      });
    }
  }
  return flags;
}

export function analyseRequest(rawText, checklist, vagueTerms) {
  const text = (rawText || '').trim();
  const vagueFlags = text ? findVagueTerms(text, vagueTerms) : [];

  const items = checklist.map((check) => {
    const rules = EXTRACTION_RULES[check.id] || [];
    const matched = text ? matchFirst(text, rules) : null;

    const vagueMatch = vagueFlags.find((f) => f.checklistId === check.id);
    if (vagueMatch) {
      return {
        ...check,
        status: 'Unclear',
        value: matched || vagueMatch.matchedText,
        sourcePhrase: vagueMatch.matchedText,
        riskNote: vagueMatch.risk,
        question: vagueMatch.question,
      };
    }

    if (matched) {
      return {
        ...check,
        status: 'Confirmed',
        value: matched,
        sourcePhrase: matched,
        riskNote: null,
      };
    }

    return {
      ...check,
      status: 'Missing',
      value: 'To be confirmed',
      sourcePhrase: null,
      riskNote: null,
    };
  });

  const confirmedCount = items.filter((i) => i.status === 'Confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'Unclear').length;
  const missingCount = items.filter((i) => i.status === 'Missing').length;
  const readinessScore = checklist.length
    ? Math.round((confirmedCount / checklist.length) * 100)
    : 0;

  return {
    rawText: text,
    items,
    vagueFlags,
    summary: {
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      total: checklist.length,
    },
    readinessScore,
  };
}

function recalculateSummary(items) {
  const confirmed = items.filter((i) => i.status === 'Confirmed').length;
  const unclear = items.filter((i) => i.status === 'Unclear').length;
  const missing = items.filter((i) => i.status === 'Missing').length;
  const total = items.length;
  const readinessScore = total ? Math.round((confirmed / total) * 100) : 0;
  return { summary: { confirmed, unclear, missing, total }, readinessScore };
}

export function applyClientReply(currentAnalysis, replyText, checklist, vagueTerms) {
  const text = (replyText || '').trim();
  if (!text) return { analysis: currentAnalysis, updatedIds: [] };

  const replyAnalysis = analyseRequest(text, checklist, vagueTerms);
  const updatedIds = [];

  const items = currentAnalysis.items.map((item) => {
    if (item.status === 'Confirmed') return item;
    const match = replyAnalysis.items.find((r) => r.id === item.id);
    if (match && match.status === 'Confirmed') {
      updatedIds.push(item.id);
      return {
        ...item,
        status: 'Confirmed',
        value: match.value,
        sourcePhrase: match.sourcePhrase,
        riskNote: null,
      };
    }
    return item;
  });

  const { summary, readinessScore } = recalculateSummary(items);
  return {
    analysis: { ...currentAnalysis, items, summary, readinessScore },
    updatedIds,
  };
}

export function assignReplyToItem(currentAnalysis, itemId, replySnippet) {
  const snippet = (replySnippet || '').trim();
  if (!snippet) return currentAnalysis;

  const items = currentAnalysis.items.map((item) => {
    if (item.id !== itemId) return item;
    return {
      ...item,
      status: 'Confirmed',
      value: snippet,
      sourcePhrase: snippet,
      riskNote: null,
    };
  });

  const { summary, readinessScore } = recalculateSummary(items);
  return { ...currentAnalysis, items, summary, readinessScore };
}
