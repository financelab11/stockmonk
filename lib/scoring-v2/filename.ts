/**
 * Data-directory filename. `CON` is a valid US ticker but a reserved Windows
 * device name, so the public ticker stays `CON` and only the directory changes.
 */
export function scoreEvidenceFileName(ticker: string): string {
  const normalized = ticker.toUpperCase();
  return normalized === "CON" ? "CON_" : normalized;
}

/**
 * Public V2 score filename. Next's file tracing drops `ROOT.json` from the
 * server bundle, so that one record uses a prefixed name.
 */
export function v2ScoreFileName(ticker: string): string {
  const safe = scoreEvidenceFileName(ticker);
  return safe === "ROOT" ? "company-ROOT" : safe;
}

/** Evidence bundles also avoid the reserved-looking `ROOT` basename. */
export function evidenceFileName(ticker: string): string {
  const safe = scoreEvidenceFileName(ticker);
  return safe === "ROOT" ? "ROOT_" : safe;
}
