// Small wrapper around localStorage.
// try/catch because localStorage can throw (private mode, storage full, bad JSON).
const CHATS_KEY = "llama3-chat:chats";
const ACTIVE_KEY = "llama3-chat:activeId";
const MODEL_KEY = "llama3-chat:lastModel";

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("Could not save to localStorage", err);
  }
}

export const loadChats = () => read(CHATS_KEY, []);
export const saveChats = (chats) => write(CHATS_KEY, chats);
export const loadActiveId = () => read(ACTIVE_KEY, null);
export const saveActiveId = (id) => write(ACTIVE_KEY, id);
export const loadLastModel = () => read(MODEL_KEY, null);
export const saveLastModel = (m) => write(MODEL_KEY, m);
