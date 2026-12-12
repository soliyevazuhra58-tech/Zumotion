export type Value =
  | { kind: "string"; value: string }
  | { kind: "number"; value: number }
  | { kind: "duration"; value: number }
  | { kind: "color"; value: string }
  | { kind: "identifier"; value: string };

export interface PropertyNode { type: "Property"; name: string; value: Value; }
export interface AnimationTrackNode { type: "AnimationTrack"; property: string; from: Value; to: Value; }
export interface KeyframeNode { type: "Keyframe"; time: number; properties: PropertyNode[]; }
export type AnimationDirection = "normal" | "reverse" | "alternate" | "alternate-reverse";
export interface AnimationNode { type: "Animation"; tracks: AnimationTrackNode[]; keyframes?: KeyframeNode[]; duration: number; easing: string; delay?: number; repeat?: number | "infinite"; direction?: AnimationDirection; }
export interface ElementNode {
  type: "Element";
  elementType: "text" | "shape" | "image" | "video" | "audio";
  source?: string;
  shape?: string;
  name: string;
  properties: PropertyNode[];
  animations: AnimationNode[];
}
export interface AudioNode { type: "Audio"; source: string; name: string; properties: PropertyNode[]; }
export interface SceneNode { type: "Scene"; name: string; elements: ElementNode[]; camera?: PropertyNode[]; start?: number; duration?: number; }
export interface ProjectNode { type: "Project"; name: string; settings: PropertyNode[]; audio: AudioNode[]; scenes: SceneNode[]; exports: PropertyNode[]; }
export type ASTNode = ProjectNode;
