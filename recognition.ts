export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670ـ’'ʻ]/gu, "")
    .replace(/ı/g, "i")
    .replace(/ٱ/g, "ا")
    .replace(/ک/g, "ك")
    .replace(/ی/g, "ي")
    .replace(/ہ/g, "ه")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

// Consume full tokens only. Resolve the current phrase again after each match
// because the same utterance may contain the start of the next step.
export function match(
  text: string,
  phrases: () => string[],
  accept: () => boolean,
) {
  const tokens = normalize(text).split(" ");
  let consumed = 0;
  for (let i = 0; i < tokens.length;) {
    const forms = phrases()
      .map((x) => normalize(x).replaceAll(" ", ""))
      .filter(Boolean);
    const limit = Math.max(0, ...forms.map((f) => f.length));
    let end = i,
      word = "";
    for (let j = i; j < tokens.length && word.length < limit; j++) {
      word += tokens[j];
      if (forms.includes(word)) end = j + 1;
    }
    if (end === i) {
      i++;
      continue;
    }
    if (!accept()) return [];
    consumed = end;
    i = end;
  }
  return tokens.slice(consumed);
}
