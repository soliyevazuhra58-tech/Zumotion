import { Token, TokenType, ZumotionSyntaxError } from "./token.js";

const twoCharacterTokens: Record<string, TokenType> = { "->": "arrow" };
const singleCharacterTokens: Record<string, TokenType> = {
  "{": "leftBrace",
  "}": "rightBrace",
  ":": "colon",
  ",": "comma",
  ".": "dot"
};

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;
  let column = 1;

  const current = () => source[index] ?? "";
  const peek = (offset = 1) => source[index + offset] ?? "";
  const advance = () => {
    const char = current();
    index++;
    if (char === "\n") { line++; column = 1; } else { column++; }
    return char;
  };
  const add = (type: TokenType, value: string, tokenLine: number, tokenColumn: number) => {
    tokens.push({ type, value, line: tokenLine, column: tokenColumn });
  };

  while (index < source.length) {
    const char = current();
    if (/\s/.test(char)) { advance(); continue; }

    if (char === "/" && peek() === "/") {
      while (index < source.length && current() !== "\n") advance();
      continue;
    }

    const tokenLine = line;
    const tokenColumn = column;

    if (char === '"' || char === "'") {
      const quote = advance();
      let value = "";
      while (index < source.length && current() !== quote) {
        if (current() === "\n") throw new ZumotionSyntaxError("Unterminated string.", tokenLine, tokenColumn);
        if (current() === "\\") {
          advance();
          const escaped = advance();
          const escapes: Record<string, string> = { n: "\n", t: "\t", r: "\r", "\\": "\\", '"': '"', "'": "'" };
          value += escapes[escaped] ?? escaped;
        } else {
          value += advance();
        }
      }
      if (current() !== quote) throw new ZumotionSyntaxError("Unterminated string.", tokenLine, tokenColumn);
      advance();
      add("string", value, tokenLine, tokenColumn);
      continue;
    }

    if (char === "#" && /[0-9a-fA-F]/.test(peek())) {
      let value = advance();
      while (/[0-9a-fA-F]/.test(current())) value += advance();
      if (![4, 5, 7, 9].includes(value.length)) {
        throw new ZumotionSyntaxError("Invalid hex color. Use #RGB, #RGBA, #RRGGBB or #RRGGBBAA.", tokenLine, tokenColumn);
      }
      add("color", value, tokenLine, tokenColumn);
      continue;
    }

    if (/[0-9]/.test(char) || (char === "-" && /[0-9]/.test(peek()))) {
      let value = advance();
      while (/[0-9]/.test(current())) value += advance();
      if (current() === "." && /[0-9]/.test(peek())) {
        value += advance();
        while (/[0-9]/.test(current())) value += advance();
      }
      if (current() === "s" && !/[a-zA-Z0-9_]/.test(peek())) {
        value += advance();
        add("duration", value, tokenLine, tokenColumn);
      } else if (current() === "d" && peek() === "e" && peek(2) === "g") {
        value += advance() + advance() + advance();
        add("identifier", value, tokenLine, tokenColumn);
      } else {
        add("number", value, tokenLine, tokenColumn);
      }
      continue;
    }

    const pair = char + peek();
    if (twoCharacterTokens[pair]) {
      advance(); advance();
      add(twoCharacterTokens[pair], pair, tokenLine, tokenColumn);
      continue;
    }
    if (singleCharacterTokens[char]) {
      advance();
      add(singleCharacterTokens[char], char, tokenLine, tokenColumn);
      continue;
    }

    if (/[a-zA-Z_]/.test(char)) {
      let value = advance();
      while (/[a-zA-Z0-9_-]/.test(current())) value += advance();
      add("identifier", value, tokenLine, tokenColumn);
      continue;
    }

    throw new ZumotionSyntaxError(`Unexpected character "${char}".`, line, column);
  }

  tokens.push({ type: "eof", value: "", line, column });
  return tokens;
}