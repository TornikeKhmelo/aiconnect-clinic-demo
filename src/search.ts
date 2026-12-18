// A small BM25 index over the site's pages, cut into passages under their headings. The visitor's own model
// writes the queries and searches again with other words when a search misses, so keyword search is enough
// for a site of this size, and the site runs no embeddings service.

import type { SitePage } from './content.ts';

export interface Passage {
  url: string;
  title: string;
  heading: string;
  text: string;
}

interface IndexedPassage extends Passage {
  length: number;
  terms: Map<string, number>;
}

export interface SiteIndex {
  passages: IndexedPassage[];
  documentFrequency: Map<string, number>;
  averageLength: number;
}

const K1 = 1.2;
const B = 0.75;
const HEADING_WEIGHT = 2;
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from', 'have', 'how', 'i', 'in',
  'is', 'it', 'my', 'of', 'on', 'or', 'the', 'to', 'what', 'when', 'where', 'which', 'with', 'you', 'your',
]);

export function tokenize(text: string): string[] {
  const plain = text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const words = plain.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.flatMap((word) => {
    if (word.length < 2 || STOP_WORDS.has(word)) {
      return [];
    }
    // A plain plural folds onto its singular: "doctors" finds "doctor".
    return [word.length > 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word];
  });
}

export function passagesOf(page: SitePage): Passage[] {
  const passages: Passage[] = [];
  let heading = page.title;
  let buffer: string[] = [];
  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text) {
      passages.push({ url: page.path, title: page.title, heading, text });
    }
    buffer = [];
  };
  for (const line of page.text.split('\n')) {
    const match = /^#{1,6}\s+(.+)$/.exec(line.trim());
    if (match) {
      flush();
      heading = match[1].trim();
    } else {
      buffer.push(line);
    }
  }
  flush();
  return passages;
}

export function buildIndex(pages: SitePage[]): SiteIndex {
  const passages = pages.flatMap(passagesOf).map((passage) => {
    const headingTokens = tokenize(`${passage.title} ${passage.heading}`);
    const tokens = [...tokenize(passage.text), ...Array.from({ length: HEADING_WEIGHT }, () => headingTokens).flat()];
    const terms = new Map<string, number>();
    for (const token of tokens) {
      terms.set(token, (terms.get(token) ?? 0) + 1);
    }
    return { ...passage, length: tokens.length, terms };
  });
  const documentFrequency = new Map<string, number>();
  for (const passage of passages) {
    for (const term of passage.terms.keys()) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }
  const averageLength = passages.reduce((sum, passage) => sum + passage.length, 0) / (passages.length || 1);
  return { passages, documentFrequency, averageLength };
}

function score(index: SiteIndex, passage: IndexedPassage, terms: string[]): number {
  let total = 0;
  for (const term of terms) {
    const frequency = passage.terms.get(term);
    if (!frequency) {
      continue;
    }
    const holders = index.documentFrequency.get(term) ?? 0;
    const idf = Math.log(1 + (index.passages.length - holders + 0.5) / (holders + 0.5));
    const norm = frequency + K1 * (1 - B + B * (passage.length / index.averageLength));
    total += idf * ((frequency * (K1 + 1)) / norm);
  }
  return total;
}

export function searchIndex(index: SiteIndex, query: string, limit = 5): Passage[] {
  const terms = [...new Set(tokenize(query))];
  if (!terms.length) {
    return [];
  }
  return index.passages
    .map((passage) => ({ passage, score: score(index, passage, terms) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ passage }) => ({ url: passage.url, title: passage.title, heading: passage.heading, text: passage.text }));
}
