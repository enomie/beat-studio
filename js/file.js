// Save and load a project as a JSON file.

const MAX_BYTES = 2 * 1024 * 1024;

export function downloadJson(data, name) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Reads the chosen file and returns the parsed JSON. Throws for files that are too large or broken.
export async function readJsonFile(file, maxBytes = MAX_BYTES) {
  if (file.size > maxBytes) throw new Error('File too large');
  return JSON.parse(await file.text());
}

// file name from the title: without characters file systems dislike
export const fileName = (title) => title.trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^[-.]+|-+$/g, '') || 'beat-studio';
