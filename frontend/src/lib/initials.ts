/** First letters of the first two words: "Anna Stores" → "AS". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? [words[0], words[1]] : [words[0] ?? '']
  return letters.map((w) => Array.from(w)[0] ?? '').join('').toUpperCase() || '?'
}
