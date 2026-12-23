// WAV files: encode channel data as 16-bit PCM and download it.

export function encodeWav(data, rate) {
  const channels = data.length;
  const frames = data[0].length;
  const dataSize = frames * channels * 2;
  const view = new DataView(new ArrayBuffer(44 + dataSize));
  let pos = 0;
  const u16 = (v) => { view.setUint16(pos, v, true); pos += 2; };
  const u32 = (v) => { view.setUint32(pos, v, true); pos += 4; };

  u32(0x46464952);                          // "RIFF"
  u32(36 + dataSize);
  u32(0x45564157);                          // "WAVE"
  u32(0x20746d66);                          // "fmt "
  u32(16);
  u16(1);                                   // PCM
  u16(channels);
  u32(rate);
  u32(rate * channels * 2);
  u16(channels * 2);
  u16(16);
  u32(0x61746164);                          // "data"
  u32(dataSize);

  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(pos, s < 0 ? s * 32768 : s * 32767, true);
      pos += 2;
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
