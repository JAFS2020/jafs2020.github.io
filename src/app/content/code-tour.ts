export type TokenKind = 'plain' | 'keyword' | 'text' | 'comment' | 'number';
export type Token = readonly [TokenKind, string];

export interface CodeSample {
  readonly title: string;
  readonly path: string;
  readonly lines: readonly (readonly Token[])[];
}
