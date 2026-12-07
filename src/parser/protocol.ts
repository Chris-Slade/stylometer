import type { ParagraphParse } from './types';

export interface ParseRequest {
  paragraphs: string[];
}

export interface ParseResponse {
  results: { text: string; parse: ParagraphParse }[];
}
