// Nothing fails silently: whatever is out of range, unknown or broken is reported here, once each.
// Runs in the page, in the audio thread and in node. It only reports; it never throws, because an
// error in the audio thread would silence the sound for good.

const seen = new Set();
export const problems = [];

// key: what counts as "the same problem" (default: the whole message)
export function report(message, key = message) {
  if (seen.has(key)) return;
  seen.add(key);
  problems.push(message);
  console.warn(`[check] ${message}`);
}
