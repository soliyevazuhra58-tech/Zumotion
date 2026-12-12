export type TokenType =
  | "identifier"
  | "string"
  | "number"
  | "duration"
  | "color"
  | "leftBrace"
  | "rightBrace"
  | "colon"
  | "comma"
  | "dot"
  | "arrow"
  | "eof";

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export class ZumotionSyntaxError extends Error {
  constructor(message: string, public readonly line: number, public readonly column: number) {
    super(`Line ${line}, column ${column}: ${message}`);
    this.name = "ZumotionSyntaxError";
  }
}