import { AsyncLocalStorage } from 'node:async_hooks';

const schoolStorage = new AsyncLocalStorage<string>();

export function withSchoolId<T>(schoolId: string, callback: () => T): T {
  return schoolStorage.run(schoolId, callback);
}

export function getCurrentSchoolId() {
  return schoolStorage.getStore();
}
