import { SourceChunk } from '../src/types';

/**
 * Text Normalization Engine
 * Handles equivalences like BCS501, bcs501, BCS 501, bcs 501,
 * and standardizes punctuation, phone numbers, and codes.
 */
export function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    // Standardize letter-number sequences like "bcs 501" or "bcs-501" -> "bcs501"
    .replace(/([a-z]+)[\s\-_]+(\d+)/gi, '$1$2')
    // Also remove unwanted punctuation but keep alphanumeric and spaces
    .replace(/[^\w\s@.:\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'what', 'is', 'the', 'of', 'in', 'at', 'to', 'for', 'a', 'an', 'how', 'do', 'i', 'can',
  'are', 'on', 'by', 'from', 'with', 'about', 'please', 'tell', 'me', 'where', 'when',
  'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'there', 'here', 'be',
  'been', 'being', 'have', 'has', 'had', 'does', 'did', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'and', 'or', 'not', 'no', 'so', 'as', 'it', 'its', 'they', 'them'
]);

/**
 * Tokenizes text into searchable word tokens, excluding common stop words
 * (e.g. for "BCS501", yields ["bcs501", "bcs", "501"])
 */
export function extractSearchTokens(query: string): string[] {
  const normalized = normalizeText(query);
  const rawTokens = normalized.split(/\s+/).filter(t => t.length > 0);
  
  const tokens = new Set<string>();
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token)) continue;
    tokens.add(token);
    // If token has alphanumeric combination like "bcs501", also add split parts
    const match = token.match(/^([a-z]+)(\d+)$/i);
    if (match) {
      if (!STOP_WORDS.has(match[1])) tokens.add(match[1]);
      tokens.add(match[2]);
      tokens.add(`${match[1]} ${match[2]}`);
    }
  }
  return Array.from(tokens);
}

/**
 * Hybrid retrieval scoring mechanism:
 * 1. Exact phrase match boost
 * 2. Normalized token match (BM25-style frequency & inverted document weighting)
 * 3. Topic & keyword alignment
 */
export function calculateRelevanceScore(
  query: string,
  chunk: SourceChunk,
  totalChunksCount: number = 100
): { score: number; matchedTerms: string[] } {
  const normalizedQuery = normalizeText(query);
  const normalizedContent = normalizeText(chunk.content);
  const queryTokens = extractSearchTokens(query);

  if (queryTokens.length === 0) {
    return { score: 0, matchedTerms: [] };
  }

  let score = 0;
  const matchedTerms: string[] = [];

  // 1. Exact phrase match boost (high weight) - only if not generic
  if (normalizedContent.includes(normalizedQuery) && normalizedQuery.length > 5) {
    score += 8.0;
    matchedTerms.push(normalizedQuery);
  }

  // 2. Token frequency scoring
  for (const token of queryTokens) {
    if (token.length < 2) continue; // skip single letters unless special

    // Check if token exists in content
    const regex = new RegExp(`\\b${token}\\b`, 'i');
    if (regex.test(normalizedContent) || normalizedContent.includes(token)) {
      matchedTerms.push(token);
      // Give higher weight to longer and more specific terms (e.g. "scholarship", "bonafide", "bcs501")
      const termWeight = token.length > 6 ? 3.0 : token.length > 3 ? 2.0 : 1.0;
      score += termWeight;

      // Count occurrences in chunk
      const count = (normalizedContent.match(new RegExp(token, 'gi')) || []).length;
      score += Math.min(count * 0.5, 2.0); // capped frequency boost
    }
  }

  // 3. Metadata & Category matching
  if (chunk.metadata?.category) {
    const categoryNorm = normalizeText(chunk.metadata.category);
    for (const token of queryTokens) {
      if (categoryNorm.includes(token)) {
        score += 2.5;
        if (!matchedTerms.includes(`category:${token}`)) {
          matchedTerms.push(`category:${token}`);
        }
      }
    }
  }

  // 4. Location / Document name matching
  const docNameNorm = normalizeText(chunk.documentName);
  for (const token of queryTokens) {
    if (docNameNorm.includes(token)) {
      score += 1.5;
    }
  }

  return {
    score: Number(score.toFixed(2)),
    matchedTerms: Array.from(new Set(matchedTerms))
  };
}
