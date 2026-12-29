const STORAGE_KEY = 'briefready:project-history';
const STORAGE_VERSION = 1;

function getStorage() {
  if (!globalThis.localStorage) {
    throw new Error('Browser storage is not available.');
  }
  return globalThis.localStorage;
}

export function loadProjectHistory() {
  try {
    const raw = getStorage().getItem(STORAGE_KEY);
    if (!raw) return [];

    const saved = JSON.parse(raw);
    if (saved?.version !== STORAGE_VERSION || !Array.isArray(saved.projects)) {
      throw new Error('Saved project history has an unsupported format.');
    }
    return saved.projects;
  } catch (error) {
    throw new Error(`Could not load project history: ${error.message}`);
  }
}

export function saveProjectHistory(projects) {
  try {
    getStorage().setItem(
      STORAGE_KEY,
      JSON.stringify({ version: STORAGE_VERSION, projects }),
    );
  } catch (error) {
    throw new Error(`Could not save project history: ${error.message}`);
  }
}
