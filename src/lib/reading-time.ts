const CJK_PATTERN =
  /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g;

export interface ReadingTimeOptions {
  cjkPerMinute?: number;
  wordsPerMinute?: number;
}

/**
 * Estimate reading time for mixed Chinese/English Markdown.
 *
 * Chinese is counted per character (roughly 350/min); Latin text is counted
 * per whitespace-separated word (200/min). Markdown syntax inflates both
 * counts slightly, which is acceptable for a reading-time label.
 */
export function estimateReadingMinutes(
  body: string,
  options: ReadingTimeOptions = {}
): number {
  const cjkPerMinute = options.cjkPerMinute ?? 350;
  const wordsPerMinute = options.wordsPerMinute ?? 200;

  if (!body || !body.trim()) return 0;

  const cjkChars = body.match(CJK_PATTERN)?.length ?? 0;
  const latinText = body.replace(CJK_PATTERN, ' ');
  const latinWords = latinText.match(/[A-Za-z0-9_]+(?:['’-][A-Za-z0-9_]+)*/g)?.length ?? 0;

  return Math.max(1, Math.ceil(cjkChars / cjkPerMinute + latinWords / wordsPerMinute));
}