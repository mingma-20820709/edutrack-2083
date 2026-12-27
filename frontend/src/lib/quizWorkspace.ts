export function markQuizWorkspaceSaved(quizId: string) {
  if (!quizId || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('quiz-workspace-data-changed', { detail: { quizId } }));
}
