// Stores all songs in the browser (localStorage). The list (titles, selected song) and each song live
// under their own keys. What a song contains and how it is checked is in model.js.

// ".../beat/" and ".../beat/index.html" should use the same storage.
// The key contains the path, so several apps on one server do not collide.
const BASE = `beat-studio:v1:${location.pathname.replace(/index\.html$/, '')}`;
const LIST = `${BASE}:songs`;
const songKey = (id) => `${BASE}:song:${id}`;
const SAVE_DELAY_MS = 200;
export const MAX_TITLE = 40;

let timer = null;
let current = null; // song of this tab

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // broken or blocked data: just start with defaults
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// always read the list fresh (a second tab may have changed it)
function library() {
  const lib = read(LIST);
  return Array.isArray(lib?.songs) ? lib : { current: null, songs: [] };
}

export const songs = () => library().songs;
export const currentId = () => current;
export const currentTitle = () => songs().find((s) => s.id === current)?.title ?? '';
export const loadSong = (id) => read(songKey(id));

// titles that already exist get a number
function freeTitle(title, ownId) {
  const base = String(title ?? '').trim().slice(0, MAX_TITLE) || 'Song';
  const used = new Set(songs().filter((s) => s.id !== ownId).map((s) => s.title));
  let name = base;
  for (let n = 2; used.has(name); n++) name = `${base.slice(0, MAX_TITLE - 4)} ${n}`;
  return name;
}

// Create a new song (without selecting it). Throws if storage is full.
export function addSong(title, data) {
  const lib = library();
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const name = freeTitle(title);
  write(songKey(id), data);
  try {
    write(LIST, { ...lib, songs: [...lib.songs, { id, title: name }] });
  } catch (e) {
    localStorage.removeItem(songKey(id));
    throw e;
  }
  return id;
}

export function selectSong(id) {
  current = id;
  write(LIST, { ...library(), current: id });
}

export function renameSong(title) {
  const lib = library();
  const song = lib.songs.find((s) => s.id === current);
  if (!song) return '';
  song.title = freeTitle(title, current);
  write(LIST, lib);
  return song.title;
}

// keeps the untouched data of a song in an older format, before it is converted and saved
export function keepOriginal(data) {
  try {
    const key = `${songKey(current)}:before-generator`;
    if (!localStorage.getItem(key)) write(key, data);
  } catch { /* storage full: the app runs on */ }
}

// Deletes the selected song. Returns false if none is left.
export function removeSong() {
  clearTimeout(timer);
  const lib = library();
  const at = lib.songs.findIndex((s) => s.id === current);
  lib.songs = lib.songs.filter((s) => s.id !== current);
  localStorage.removeItem(songKey(current));
  localStorage.removeItem(`${songKey(current)}:before-generator`);
  localStorage.removeItem(`${songKey(current)}:before-zapfix`);
  current = lib.songs[Math.max(0, at - 1)]?.id ?? null;
  write(LIST, { ...lib, current });
  return current !== null;
}

// One-time repair of saved songs: the start pitch used to be 2x by default, so every sound that did not set it
// zapped down an octave. Only the untouched default is changed; the old song is kept beside it.
function removeZap() {
  const done = `${BASE}:zap-removed`;
  try {
    if (localStorage.getItem(done)) return;
    for (const key of [BASE, ...songs().map((s) => songKey(s.id))]) {
      const data = read(key);
      const hit = (data?.synths ?? []).filter((s) => s?.params?.pitchDrop === 2 && s.params.pitchDecay === 0.08);
      if (!hit.length) continue;
      write(`${key}:before-zapfix`, data);
      for (const synth of hit) synth.params.pitchDrop = 1;
      write(key, data);
    }
    write(done, true);
  } catch { /* storage full or blocked: try again next time */ }
}

// On start: load the selected song. The first time, the former single state becomes the first song
// (it stays under the old key for safety until reset).
export function load() {
  removeZap();
  const lib = library();
  current = lib.songs.some((s) => s.id === lib.current) ? lib.current : lib.songs[0]?.id ?? null;
  if (current) return loadSong(current);
  const old = read(BASE);
  try {
    selectSong(addSong('Untitled', old));
  } catch {
    // storage full or blocked: the app runs on anyway
  }
  return old;
}

// Saves the selected song immediately (before switching).
export function store(data) {
  clearTimeout(timer);
  if (!songs().some((s) => s.id === current)) return;
  try {
    write(songKey(current), data);
  } catch {
    // storage full or blocked
  }
}

// Deletes everything stored (and a pending save).
export function clear() {
  clearTimeout(timer);
  try {
    for (const s of songs()) {
      localStorage.removeItem(songKey(s.id));
      localStorage.removeItem(`${songKey(s.id)}:before-generator`);
      localStorage.removeItem(`${songKey(s.id)}:before-zapfix`);
    }
    localStorage.removeItem(LIST);
    localStorage.removeItem(BASE);
    localStorage.removeItem(`${BASE}:before-zapfix`);
  } catch { /* egal */ }
}

// Collects changes and saves shortly after.
export function save(getState) {
  clearTimeout(timer);
  timer = setTimeout(() => store(getState()), SAVE_DELAY_MS);
}
