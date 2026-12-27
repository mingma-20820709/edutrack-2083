export type QuizWorkspaceSection = 'settings' | 'rounds' | 'questions' | 'participants' | 'selection' | 'review' | 'live' | 'results';

const storageKey = (quizId: string) => `edutrack:quiz-workspace:saved:${quizId}`;

export function markQuizWorkspaceSaved(quizId: string, section: QuizWorkspaceSection) {
  if (!quizId || typeof window === 'undefined') return;
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey(quizId)) || '[]') as string[];
    const next = [...new Set([...saved, section])];
    window.localStorage.setItem(storageKey(quizId), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('quiz-workspace-saved', { detail: { quizId, section, saved: next } }));
  } catch {
    window.dispatchEvent(new CustomEvent('quiz-workspace-saved', { detail: { quizId, section, saved: [section] } }));
  }
}

export function getQuizWorkspaceSaved(quizId: string): string[] {
  if (!quizId || typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey(quizId)) || '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch { return []; }
}
