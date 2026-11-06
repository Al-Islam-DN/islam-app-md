export function normalizeArabic(text: string) {
  return text.normalize("NFKC").replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/[^\u0621-\u064a\s]/g, " ").trim().split(/\s+/).filter(Boolean);
}
export function compareRecitation(expected: string, heard: string) {
  const a = normalizeArabic(expected), b = normalizeArabic(heard);
  if (!a.length || !b.length) return 0;
  let row = b.map((_, i) => i + 1); row.unshift(0);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min((next[j - 1] ?? 0) + 1, (row[j] ?? 0) + 1, (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return Math.round(100 * Math.max(0, 1 - (row[b.length] ?? 0) / Math.max(a.length, b.length)));
}