import { AnimationNode, AnimationTrackNode, AudioNode, ElementNode, KeyframeNode, ProjectNode, PropertyNode, SceneNode, Value } from "./ast.js";
import { Token, ZumotionSyntaxError } from "./token.js";

class Parser {
  private current = 0;
  constructor(private readonly tokens: Token[]) {}

  parse(): ProjectNode {
    this.consumeKeyword("project");
    const name = this.consume("string", "Expected a project name.");
    const settings = this.parsePropertyBlockAfterKeyword("settings");
    const audio: AudioNode[] = [];
    while (this.checkKeyword("audio")) audio.push(this.parseAudio());
    const scenes: SceneNode[] = [];
    while (this.checkKeyword("scene")) scenes.push(this.parseScene());
    const exports = this.parsePropertyBlockAfterKeyword("export");
    this.consume("eof", "Unexpected content after export block.");
    if (!scenes.length) this.error("A project must contain at least one scene.");
    return { type: "Project", name: name.value, settings, audio, scenes, exports };
  }

  private parseAudio(): AudioNode {
    this.consumeKeyword("audio");
    const source = this.consume("string", "Expected a quoted audio file path.").value;
    this.consumeKeyword("as");
    const name = this.consume("identifier", "Expected an audio track name after as.").value;
    this.consume("leftBrace", 'Expected "{" to start audio track properties.');
    const properties: PropertyNode[] = [];
    while (!this.check("rightBrace") && !this.check("eof")) properties.push(this.parseProperty());
    this.consume("rightBrace", 'Expected "}" to close audio track.');
    return { type: "Audio", source, name, properties };
  }

  private parseScene(): SceneNode {
    this.consumeKeyword("scene");
    const name = this.consume("string", "Expected a scene name.");
    let start: number | undefined;
    let duration: number | undefined;
    if (this.checkKeyword("at")) {
      this.advance();
      const value = this.consume("duration", 'Expected a scene start time such as 2s after "at".');
      start = Number(value.value.slice(0, -1));
    }
    if (this.checkKeyword("for")) {
      this.advance();
      const value = this.consume("duration", 'Expected a scene duration such as 3s after "for".');
      duration = Number(value.value.slice(0, -1));
    }
    this.consume("leftBrace", 'Expected "{" after scene name and optional timing.');
    const elements: ElementNode[] = [];
    let camera: PropertyNode[] | undefined;
    while (!this.check("rightBrace") && !this.check("eof")) {
      if (this.checkKeyword("camera")) {
        if (camera) this.error('A scene can only have one "camera" block.');
        camera = this.parsePropertyBlockAfterKeyword("camera");
      } else elements.push(this.parseElement());
    }
    this.consume("rightBrace", 'Expected "}" to close scene.');
    return { type: "Scene", name: name.value, elements, camera, start, duration };
  }

  private parseElement(): ElementNode {
    const typeToken = this.consume("identifier", "Expected an element: text, shape, image, video or audio.");
    const elementType = typeToken.value;
    if (!["text", "shape", "image", "video", "audio"].includes(elementType)) this.errorAt(typeToken, `Unknown element type "${elementType}".`);
    let source: string | undefined;
    let shape: string | undefined;
    if (elementType === "text" || elementType === "image" || elementType === "video" || elementType === "audio") {
      source = this.consume("string", `Expected a quoted value after ${elementType}.`).value;
    } else {
      shape = this.consume("identifier", "Expected a shape name after shape.").value;
    }
    this.consumeKeyword("as");
    const name = this.consume("identifier", "Expected an element name after as.").value;
    this.consume("leftBrace", 'Expected "{" to start element properties.');
    const properties: PropertyNode[] = [];
    const animations: AnimationNode[] = [];
    while (!this.check("rightBrace") && !this.check("eof")) {
      if (this.checkKeyword("animate")) animations.push(this.parseAnimation());
      else properties.push(this.parseProperty());
    }
    this.consume("rightBrace", 'Expected "}" to close element.');
    return { type: "Element", elementType: elementType as ElementNode["elementType"], source, shape, name, properties, animations };
  }

  private parseAnimation(): AnimationNode {
    this.consumeKeyword("animate");
    this.consume("leftBrace", 'Expected "{" after animate.');
    const tracks: AnimationTrackNode[] = [];
    const keyframes: KeyframeNode[] = [];
    let duration: number | undefined;
    let delay = 0;
    let repeat: number | "infinite" = 1;
    let direction: "normal" | "reverse" | "alternate" | "alternate-reverse" = "normal";
    let easing = "linear";
    while (!this.check("rightBrace") && !this.check("eof")) {
      if (this.checkKeyword("keyframe")) {
        this.advance();
        const time = this.consume("duration", "Expected a keyframe time such as 1s.");
        this.consume("leftBrace", 'Expected "{" after keyframe time.');
        const properties: PropertyNode[] = [];
        while (!this.check("rightBrace") && !this.check("eof")) properties.push(this.parseProperty());
        this.consume("rightBrace", 'Expected "}" to close keyframe.');
        keyframes.push({ type: "Keyframe", time: Number(time.value.slice(0, -1)), properties });
        continue;
      }
      const name = this.consume("identifier", "Expected an animation property.");
      this.consume("colon", 'Expected ":" after animation property.');
      const from = this.parseValue();
      if (name.value === "duration") {
        if (from.kind !== "duration") this.errorAt(this.tokens[this.current - 1]!, "Animation duration must use seconds, for example 1s.");
        duration = from.value;
      } else if (name.value === "delay") {
        if (from.kind !== "duration") this.errorAt(this.tokens[this.current - 1]!, "Animation delay must use seconds, for example 0.5s.");
        delay = from.value;
      } else if (name.value === "repeat") {
        if (from.kind === "number") repeat = from.value;
        else if (from.kind === "identifier" && from.value === "infinite") repeat = "infinite";
        else this.errorAt(this.tokens[this.current - 1]!, 'Repeat must be a positive integer or "infinite".');
      } else if (name.value === "direction") {
        if (from.kind !== "identifier") this.errorAt(this.tokens[this.current - 1]!, "Animation direction must be a named value.");
        direction = from.value as typeof direction;
      } else if (name.value === "easing") {
        if (from.kind !== "identifier") this.errorAt(this.tokens[this.current - 1]!, "Easing must be a named value.");
        easing = from.value;
      } else {
        const separator = this.consume("identifier", 'Expected "to" between animation start and end values.');
        if (separator.value !== "to") this.errorAt(separator, 'Expected "to" between animation start and end values.');
        const to = this.parseValue();
        tracks.push({ type: "AnimationTrack", property: name.value, from, to });
      }
      this.match("comma");
    }
    this.consume("rightBrace", 'Expected "}" to close animate block.');
    if (duration === undefined) this.error("Animation is missing duration, for example duration: 1s.");
    if (!tracks.length && !keyframes.length) this.error("Animation must contain at least one track or keyframe.");
    return { type: "Animation", tracks, keyframes, duration: duration!, easing, delay, repeat, direction };
  }

  private parsePropertyBlockAfterKeyword(keyword: string): PropertyNode[] {
    this.consumeKeyword(keyword);
    this.consume("leftBrace", `Expected "{" after ${keyword}.`);
    const properties: PropertyNode[] = [];
    while (!this.check("rightBrace") && !this.check("eof")) properties.push(this.parseProperty());
    this.consume("rightBrace", `Expected "}" to close ${keyword} block.`);
    return properties;
  }
  private parseProperty(): PropertyNode {
    const name = this.consume("identifier", "Expected a property name.");
    this.consume("colon", 'Expected ":" after property name.');
    const value = this.parseValue();
    this.match("comma");
    return { type: "Property", name: name.value, value };
  }
  private parseValue(): Value {
    const token = this.advance();
    switch (token.type) {
      case "string": return { kind: "string", value: token.value };
      case "number": return { kind: "number", value: Number(token.value) };
      case "duration": return { kind: "duration", value: Number(token.value.slice(0, -1)) };
      case "color": return { kind: "color", value: token.value };
      case "identifier": return { kind: "identifier", value: token.value };
      default: return this.errorAt(token, "Expected a property value.");
    }
  }
  private consumeKeyword(keyword: string): Token {
    if (!this.checkKeyword(keyword)) this.error(`Expected "${keyword}".`);
    return this.advance();
  }
  private checkKeyword(keyword: string): boolean { return this.check("identifier") && this.peek().value === keyword; }
  private consume(type: Token["type"], message: string): Token {
    if (this.check(type)) return this.advance();
    return this.error(message);
  }
  private check(type: Token["type"]): boolean { return this.peek().type === type; }
  private match(type: Token["type"]): boolean {
    if (!this.check(type)) return false;
    this.advance();
    return true;
  }
  private advance(): Token {
    const token = this.peek();
    if (token.type !== "eof") this.current++;
    return token;
  }
  private peek(): Token { return this.tokens[this.current]!; }
  private error(message: string): never {
    const token = this.peek();
    throw new ZumotionSyntaxError(message, token.line, token.column);
  }
  private errorAt(token: Token, message: string): never {
    throw new ZumotionSyntaxError(message, token.line, token.column);
  }
}
export function parse(tokens: Token[]): ProjectNode { return new Parser(tokens).parse(); }
