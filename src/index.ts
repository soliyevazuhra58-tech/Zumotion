export { tokenize } from "./lexer.js";
export { parse } from "./parser.js";
export type * from "./ast.js";
export { ZumotionSyntaxError } from "./token.js";

import { tokenize } from "./lexer.js";
import { parse } from "./parser.js";

export function compile(source: string) {
  const tokens = tokenize(source);
  return parse(tokens);
}