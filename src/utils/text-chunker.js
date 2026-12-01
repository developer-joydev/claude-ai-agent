export const chunkText = (text, { chunkSize = 4000, overlap = 500 } = {}) => {
  if (typeof text !== "string" || !text.trim()) {
    return [];
  }

  if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
    throw new Error("Invalid chunk size or overlap configuration");
  }

  const normalizedText = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const chunks = [];
  let start = 0;

  while (start < normalizedText.length) {
    let end = Math.min(start + chunkSize, normalizedText.length);

    // Prefer breaking at a paragraph or sentence boundary.
    if (end < normalizedText.length) {
      const boundary = normalizedText.lastIndexOf("\n\n", end);

      if (boundary > start + chunkSize * 0.6) {
        end = boundary;
      } else {
        const sentenceBoundary = normalizedText.lastIndexOf(". ", end);

        if (sentenceBoundary > start + chunkSize * 0.6) {
          end = sentenceBoundary + 1;
        }
      }
    }

    const chunk = normalizedText.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= normalizedText.length) {
      break;
    }

    start = end - overlap;
  }

  return chunks;
};
