/**
 * Draft autosave helpers. Drafts live inside the main data object:
 *   drafts: {
 *     question: { title, description, format, category, tagsInput, images, updatedAt } | null,
 *     answers: { [questionId]: { body, format, images, updatedAt } },
 *   }
 * Pure functions — App state owns persistence.
 */

export function emptyDrafts() {
  return { question: null, answers: {} };
}

export function isQuestionDraftEmpty(draft) {
  if (!draft) return true;
  return (
    !String(draft.title || '').trim() &&
    !String(draft.description || '').replace(/<[^>]*>/g, '').trim() &&
    !String(draft.tagsInput || '').trim() &&
    !(draft.images && draft.images.length)
  );
}

export function isAnswerDraftEmpty(draft) {
  if (!draft) return true;
  return (
    !String(draft.body || '').replace(/<[^>]*>/g, '').trim() &&
    !(draft.images && draft.images.length)
  );
}

export function setQuestionDraft(drafts, draft) {
  const base = drafts && typeof drafts === 'object' ? drafts : emptyDrafts();
  return {
    ...base,
    question: isQuestionDraftEmpty(draft)
      ? null
      : { ...draft, updatedAt: new Date().toISOString() },
  };
}

export function clearQuestionDraft(drafts) {
  const base = drafts && typeof drafts === 'object' ? drafts : emptyDrafts();
  return { ...base, question: null };
}

export function setAnswerDraft(drafts, questionId, draft) {
  const base = drafts && typeof drafts === 'object' ? drafts : emptyDrafts();
  const answers = { ...(base.answers || {}) };
  if (isAnswerDraftEmpty(draft)) delete answers[questionId];
  else answers[questionId] = { ...draft, updatedAt: new Date().toISOString() };
  return { ...base, answers };
}

export function clearAnswerDraft(drafts, questionId) {
  return setAnswerDraft(drafts, questionId, null);
}

export function getAnswerDraft(drafts, questionId) {
  return drafts?.answers?.[questionId] || null;
}
