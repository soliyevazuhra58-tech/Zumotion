import { ZumotionSyntaxError } from "./token.js";

type Token = { value: string; kind: "id" | "number" | "string" | "symbol" | "eof"; line: number; column: number };
type Expr = any;
type Stmt = any;

function lex(source: string): Token[] {
  const out: Token[] = [];
  let i = 0, line = 1, column = 1;
  const push = (value: string, kind: Token["kind"], l: number, c: number) => out.push({ value, kind, line: l, column: c });
  while (i < source.length) {
    const c = source[i]!;
    if (/\s/.test(c)) { if (c === "\n") { line++; column = 1; } else column++; i++; continue; }
    if (c === "/" && source[i + 1] === "/") { while (i < source.length && source[i] !== "\n") { i++; column++; } continue; }
    const l = line, col = column;
    const rest = source.slice(i);
    const match = /^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\d+(?:\.\d+)?s?|[A-Za-z_][A-Za-z0-9_]*|==|!=|<=|>=|&&|\|\||[{}()[\],;:.=+\-*/%!<>])/.exec(rest);
    if (!match) throw new ZumotionSyntaxError("Unexpected character " + JSON.stringify(c) + ".", line, column);
    const value = match[0]; i += value.length; column += value.length;
    if (value.startsWith('"') || value.startsWith("'")) {
      try { push(value.startsWith('"') ? JSON.parse(value) : value.slice(1, -1).replace(/\\'/g, "'"), "string", l, col); }
      catch { throw new ZumotionSyntaxError("Invalid string literal.", l, col); }
    } else if (/^\d/.test(value)) push(value, "number", l, col);
    else if (/^[A-Za-z_]/.test(value)) push(value, "id", l, col);
    else push(value, "symbol", l, col);
  }
  out.push({ value: "", kind: "eof", line, column });
  return out;
}

class ScriptParser {
  private i = 0;
  constructor(private t: Token[]) {}
  private peek() { return this.t[this.i]!; }
  private take() { return this.t[this.i++]!; }
  private is(v: string) { return this.peek().value === v; }
  private eat(v: string) { if (this.is(v)) { this.take(); return true; } return false; }
  private need(v: string) { if (!this.eat(v)) this.fail("Expected " + JSON.stringify(v) + "."); }
  private fail(message: string): never { const t = this.peek(); throw new ZumotionSyntaxError(message, t.line, t.column); }
  private id() { const t = this.take(); if (t.kind !== "id") throw new ZumotionSyntaxError("Expected an identifier.", t.line, t.column); return t.value; }
  parse(): Stmt[] { const body: Stmt[] = []; while (this.peek().kind !== "eof") body.push(this.statement()); return body; }
  private block(): Stmt[] { this.need("{"); const b: Stmt[] = []; while (!this.is("}") && this.peek().kind !== "eof") b.push(this.statement()); this.need("}"); return b; }
  private statement(): Stmt {
    if (this.eat(";")) return { kind: "empty" };
    if (this.eat("let") || this.eat("const")) { const constant = this.t[this.i - 1]!.value === "const"; const name = this.id(); this.need("="); const value = this.expression(); this.eat(";"); return { kind: "declare", name, value, constant }; }
    if (this.eat("fn") || this.eat("function") || this.eat("component")) {
      const kind = this.t[this.i - 1]!.value; const name = this.id(); this.need("("); const params: string[] = [];
      if (!this.is(")")) do { params.push(this.id()); } while (this.eat(","));
      this.need(")"); return { kind: kind === "component" ? "component" : "function", name, params, body: this.block() };
    }
    if (this.eat("if")) { this.need("("); const test = this.expression(); this.need(")"); const yes = this.block(); const no = this.eat("else") ? (this.is("if") ? [this.statement()] : this.block()) : []; return { kind: "if", test, yes, no }; }
    if (this.eat("for")) { this.need("("); const name = this.id(); this.need("in"); const iterable = this.expression(); this.need(")"); return { kind: "for", name, iterable, body: this.block() }; }
    if (this.eat("while")) { this.need("("); const test = this.expression(); this.need(")"); return { kind: "while", test, body: this.block() }; }
    if (this.eat("return")) { const value = this.is(";") || this.is("}") ? null : this.expression(); this.eat(";"); return { kind: "return", value }; }
    if (this.eat("break")) { this.eat(";"); return { kind: "break" }; }
    if (this.eat("continue")) { this.eat(";"); return { kind: "continue" }; }
    if (this.eat("on")) { const event = this.id(); return { kind: "event", event, body: this.block() }; }
    if (this.eat("keyframes")) {
      const name = this.id(); this.need("{"); const frames: any[] = [];
      while (!this.is("}") && this.peek().kind !== "eof") {
        const time = this.take(); if (time.kind !== "number" || !time.value.endsWith("s")) throw new ZumotionSyntaxError("Keyframe time must use seconds, e.g. 0.5s.", time.line, time.column);
        this.need("{"); const properties: Record<string, Expr> = {};
        while (!this.is("}") && this.peek().kind !== "eof") { const property = this.id(); this.need(":"); properties[property] = this.expression(); this.eat(";"); this.eat(","); }
        this.need("}"); frames.push({ time: Number(time.value.slice(0, -1)), properties });
      }
      this.need("}"); return { kind: "keyframes", name, frames };
    }
    const value = this.expression();
    if (this.eat("=")) { const assigned = this.expression(); this.eat(";"); return { kind: "assignTarget", target: value, value: assigned }; }
    this.eat(";"); return { kind: "expression", value };
  }
  private expression(min = 0): Expr {
    let left: Expr;
    const t = this.take();
    if (t.value === "!" || t.value === "-" || t.value === "not") left = { type: "unary", op: t.value, value: this.expression(8) };
    else if (t.value === "(") { left = this.expression(); this.need(")"); }
    else if (t.value === "[") { const items: Expr[] = []; if (!this.is("]")) do { items.push(this.expression()); } while (this.eat(",")); this.need("]"); left = { type: "array", items }; }
    else if (t.value === "{") { const entries: any[] = []; if (!this.is("}")) do { const key = this.take(); if (!["id", "string", "number"].includes(key.kind)) this.fail("Expected an object key."); this.need(":"); entries.push([key.value, this.expression()]); } while (this.eat(",")); this.need("}"); left = { type: "object", entries }; }
    else if (t.kind === "number") left = { type: "literal", value: t.value.endsWith("s") ? Number(t.value.slice(0, -1)) : Number(t.value) };
    else if (t.kind === "string") left = { type: "literal", value: t.value };
    else if (t.value === "true" || t.value === "false" || t.value === "null") left = { type: "literal", value: t.value === "null" ? null : t.value === "true" };
    else if (t.kind === "id") left = { type: "name", name: t.value };
    else throw new ZumotionSyntaxError("Expected an expression.", t.line, t.column);

    while (true) {
      if (this.is("(") && 10 >= min) { this.take(); const args: Expr[] = []; if (!this.is(")")) do { args.push(this.expression()); } while (this.eat(",")); this.need(")"); left = { type: "call", callee: left, args }; continue; }
      if ((this.is(".") || this.is("[")) && 10 >= min) {
        if (this.eat(".")) left = { type: "member", object: left, key: { type: "literal", value: this.id() } };
        else { this.need("["); const key = this.expression(); this.need("]"); left = { type: "member", object: left, key }; }
        continue;
      }
      const op = this.peek().value; const precedence: Record<string, number> = { "||":1, or:1, "&&":2, and:2, "==":3, "!=":3, "<":4, ">":4, "<=":4, ">=":4, "+":5, "-":5, "*":6, "/":6, "%":6 };
      const p = precedence[op]; if (p === undefined || p < min) break;
      this.take(); const right = this.expression(p + 1); left = { type: "binary", op, left, right };
    }
    return left;
  }
}

class Scope {
  private values = new Map<string, { value: any; constant: boolean }>();
  constructor(readonly parent?: Scope) {}
  define(name: string, value: any, constant = false) { if (this.values.has(name)) throw new Error("Variable already declared: " + name); this.values.set(name, { value, constant }); }
  get(name: string): any { if (this.values.has(name)) return this.values.get(name)!.value; if (this.parent) return this.parent.get(name); throw new Error("Unknown variable: " + name); }
  set(name: string, value: any): void { if (this.values.has(name)) { const item = this.values.get(name)!; if (item.constant) throw new Error("Cannot reassign constant: " + name); item.value = value; return; } if (this.parent) return this.parent.set(name, value); throw new Error("Unknown variable: " + name); }
}

type RuntimeContext = { events: Record<string, Array<() => any>>; keyframes: Record<string, any[]>; steps: number };
class ReturnSignal { constructor(readonly value: any) {} }
class BreakSignal {}
class ContinueSignal {}

function evaluate(expr: Expr, scope: Scope): any {
  switch (expr.type) {
    case "literal": return expr.value;
    case "name": return scope.get(expr.name);
    case "array": return expr.items.map((x: Expr) => evaluate(x, scope));
    case "object": return Object.fromEntries(expr.entries.map(([k, v]: [string, Expr]) => [k, evaluate(v, scope)]));
    case "member": { const object = evaluate(expr.object, scope); const key = evaluate(expr.key, scope); if (object == null) throw new Error("Cannot read a property of null."); return object[key]; }
    case "call": { const fn = evaluate(expr.callee, scope); if (typeof fn !== "function") throw new Error("Value is not callable."); return fn(...expr.args.map((x: Expr) => evaluate(x, scope))); }
    case "unary": { const v = evaluate(expr.value, scope); return expr.op === "-" ? -v : !v; }
    case "binary": {
      const a = evaluate(expr.left, scope);
      if (expr.op === "&&" || expr.op === "and") return a && evaluate(expr.right, scope);
      if (expr.op === "||" || expr.op === "or") return a || evaluate(expr.right, scope);
      const b = evaluate(expr.right, scope);
      switch (expr.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return a / b; case "%": return a % b; case "==": return a === b; case "!=": return a !== b; case "<": return a < b; case ">": return a > b; case "<=": return a <= b; case ">=": return a >= b; }
    }
  }
  return undefined;
}
function execute(body: Stmt[], scope: Scope, context: RuntimeContext): any {
  for (const stmt of body) {
    if (++context.steps > 100000) throw new Error("Execution step limit exceeded (100000).");
    switch (stmt.kind) {
      case "empty": break;
      case "declare": scope.define(stmt.name, evaluate(stmt.value, scope), stmt.constant); break;
      case "assign": scope.set(stmt.name, evaluate(stmt.value, scope)); break;
      case "assignTarget": {
        const value = evaluate(stmt.value, scope);
        if (stmt.target.type === "name") scope.set(stmt.target.name, value);
        else if (stmt.target.type === "member") { const object = evaluate(stmt.target.object, scope); const key = evaluate(stmt.target.key, scope); if (object == null) throw new Error("Cannot assign a property of null."); object[key] = value; }
        else throw new Error("Invalid assignment target.");
        break;
      }
      case "expression": evaluate(stmt.value, scope); break;
      case "return": throw new ReturnSignal(stmt.value ? evaluate(stmt.value, scope) : null);
      case "break": throw new BreakSignal();
      case "continue": throw new ContinueSignal();
      case "if": execute(evaluate(stmt.test, scope) ? stmt.yes : stmt.no, new Scope(scope), context); break;
      case "for": {
        const iterable = evaluate(stmt.iterable, scope);
        if (iterable == null || typeof iterable[Symbol.iterator] !== "function") throw new Error("for-in requires an iterable value.");
        for (const value of iterable) { const child = new Scope(scope); child.define(stmt.name, value); try { execute(stmt.body, child, context); } catch (e) { if (e instanceof BreakSignal) break; if (!(e instanceof ContinueSignal)) throw e; } }
        break;
      }
      case "while": { let count = 0; while (evaluate(stmt.test, scope)) { if (++count > 10000) throw new Error("while loop iteration limit exceeded."); try { execute(stmt.body, new Scope(scope), context); } catch (e) { if (e instanceof BreakSignal) break; if (!(e instanceof ContinueSignal)) throw e; } } break; }
      case "function":
      case "component": {
        const fn = (...args: any[]) => { const child = new Scope(scope); stmt.params.forEach((name: string, i: number) => child.define(name, args[i])); try { const result = execute(stmt.body, child, context); return stmt.kind === "component" ? { type: "Component", name: stmt.name, value: result ?? null } : result; } catch (e) { if (e instanceof ReturnSignal) return stmt.kind === "component" ? { type: "Component", name: stmt.name, value: e.value } : e.value; throw e; } };
        scope.define(stmt.name, fn, true); break;
      }
      case "event": { (context.events[stmt.event] ??= []).push(() => execute(stmt.body, new Scope(scope), context)); break; }
      case "keyframes": context.keyframes[stmt.name] = stmt.frames.map((frame: any) => ({ time: frame.time, properties: Object.fromEntries(Object.entries(frame.properties).map(([k, v]) => [k, evaluate(v as Expr, scope)])) })); break;
    }
  }
  return undefined;
}

export interface ScriptResult { value: unknown; events: Record<string, Array<() => unknown>>; keyframes: Record<string, Array<{ time: number; properties: Record<string, unknown> }>>; }
export function compileScript(source: string): Stmt[] { return new ScriptParser(lex(source)).parse(); }
export function runScript(source: string): ScriptResult {
  const context: RuntimeContext = { events: {}, keyframes: {}, steps: 0 };
  const scope = new Scope();
  scope.define("Math", Math, true);
  scope.define("min", Math.min, true); scope.define("max", Math.max, true);
  scope.define("abs", Math.abs, true); scope.define("round", Math.round, true);
  let value: unknown;
  try { execute(compileScript(source), scope, context); }
  catch (e) { if (e instanceof ReturnSignal) value = e.value; else throw e; }
  return { value, events: context.events, keyframes: context.keyframes };
}
