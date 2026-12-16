(function (root) {
  const AI_STYLE_PHRASES = [
    "it is important to note",
    "plays a crucial role",
    "in today's fast-paced world",
    "in today's world",
    "delve into",
    "in conclusion",
    "furthermore",
    "moreover",
    "comprehensive",
    "seamless",
    "robust",
    "landscape",
    "various aspects",
    "결론적으로",
    "중요한 점은",
    "살펴보겠습니다",
    "다양한 측면에서",
    "핵심적인 역할",
    "뿐만 아니라",
    "종합적으로",
    "더 나아가",
  ];

  function isWordCharacter(character) {
    return Boolean(character && /[\p{L}\p{N}_]/u.test(character));
  }

  function findPhraseMatches(text) {
    const normalized = text.toLocaleLowerCase();
    const candidates = [];

    for (const phrase of AI_STYLE_PHRASES) {
      const needle = phrase.toLocaleLowerCase();
      let fromIndex = 0;
      while (fromIndex < normalized.length) {
        const start = normalized.indexOf(needle, fromIndex);
        if (start === -1) break;
        const end = start + needle.length;
        const hasLatinWord = /[a-z]/i.test(phrase);
        if (
          !hasLatinWord ||
          (!isWordCharacter(normalized[start - 1]) && !isWordCharacter(normalized[end]))
        ) {
          candidates.push({ start, end, phrase });
        }
        fromIndex = start + needle.length;
      }
    }

    candidates.sort((a, b) => a.start - b.start || b.end - a.end);
    const matches = [];
    for (const candidate of candidates) {
      if (matches.length && candidate.start < matches[matches.length - 1].end) continue;
      matches.push(candidate);
    }
    return matches;
  }

  function getSentences(text) {
    return (text.match(/[^.!?。！？\n]+[.!?。！？]?/gu) || [])
      .map((sentence) => sentence.trim())
      .filter(Boolean);
  }

  function repeatedOpening(sentences) {
    const ignored = new Set(["a", "an", "the", "it", "this", "that", "i", "we", "you", "he", "she", "they"]);
    const counts = new Map();
    for (const sentence of sentences) {
      const firstWord = sentence.match(/[\p{L}\p{N}]+/u)?.[0]?.toLocaleLowerCase();
      if (!firstWord || ignored.has(firstWord)) continue;
      counts.set(firstWord, (counts.get(firstWord) || 0) + 1);
    }
    return [...counts].find(([, count]) => count >= 3)?.[0] || null;
  }

  function hasSimilarSentenceLengths(sentences) {
    if (sentences.length < 5) return false;
    const lengths = sentences.map((sentence) => Array.from(sentence).length);
    const average = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;
    if (!average) return false;
    const variance = lengths.reduce((sum, length) => sum + (length - average) ** 2, 0) / lengths.length;
    return Math.sqrt(variance) / average < 0.18;
  }

  function analyzeText(text) {
    const source = typeof text === "string" ? text : "";
    const allMatches = findPhraseMatches(source);
    const sentences = getSentences(source);
    const opening = repeatedOpening(sentences);
    const similarLengths = hasSimilarSentenceLengths(sentences);
    const enoughText = source.trim().length >= 100 && sentences.length >= 3;
    const signals = [];

    if (allMatches.length) {
      signals.push(`${allMatches.length} common formulaic phrase${allMatches.length === 1 ? "" : "s"} found; highlighted below.`);
    }
    if (opening) signals.push(`Several sentences begin with “${opening}”.`);
    if (similarLengths) signals.push("Sentence lengths are unusually similar.");

    const score = Math.min(
      100,
      Math.min(allMatches.length, 5) * 12 + (opening ? 20 : 0) + (similarLengths ? 20 : 0),
    );

    const paragraphs = [];
    let offset = 0;
    for (const paragraphText of source.split(/\n{2,}/u)) {
      const start = source.indexOf(paragraphText, offset);
      if (start === -1) continue;
      const end = start + paragraphText.length;
      paragraphs.push({
        text: paragraphText,
        matches: allMatches
          .filter((match) => match.start >= start && match.end <= end)
          .map((match) => ({ start: match.start - start, end: match.end - start })),
      });
      offset = end;
    }

    return { enoughText, score, signals, paragraphs };
  }

  root.CleanMyTextStyleAnalysis = { analyzeText };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { analyzeText };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
