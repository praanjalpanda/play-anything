export type Motif = "tri" | "diamond" | "dots" | "wave" | "key" | "leaf" | "star" | "none";
export type Texture = "wood" | "stone" | "cloth" | "none";
export type Look = { table: string; edge: string; trim: string; board: string; alt: string; line: string; mark: string; a: string; b: string; motif: Motif; tex: Texture; names: [string, string] };

// Each look is one place's materials: the table under the board, the frame and its ornament, the playing surface, and the two sides' pieces.
export const LOOKS = {
  nepal:    { table: "#7a1f2b", edge: "#3b1116", trim: "#e8b23a", board: "#d9a441", alt: "#c98f2f", line: "#4a1a14", mark: "#fff3cf", a: "#c8331f", b: "#f6efe0", motif: "tri", tex: "wood", names: ["Red", "Ivory"] },
  tamil:    { table: "#0f4a42", edge: "#5a2d14", trim: "#f2d9a6", board: "#b5522b", alt: "#a54723", line: "#f7e7c6", mark: "#ffd45c", a: "#ffb020", b: "#f7f0e2", motif: "leaf", tex: "stone", names: ["Gold", "Ivory"] },
  amazon:   { table: "#12362a", edge: "#2a1a10", trim: "#e2542c", board: "#cf9a5b", alt: "#c08a4a", line: "#2f1a10", mark: "#fff0c9", a: "#f0b429", b: "#5b3a24", motif: "key", tex: "wood", names: ["Gold", "Brown"] },
  prairie:  { table: "#2b5a66", edge: "#5a2f1c", trim: "#f0c46a", board: "#d8b184", alt: "#caa172", line: "#5a2f1c", mark: "#fff6df", a: "#b5452c", b: "#f4ead6", motif: "diamond", tex: "cloth", names: ["Red", "Ivory"] },
  tavern:   { table: "#2f3b2c", edge: "#40230f", trim: "#c99a4b", board: "#a9713a", alt: "#8f5b2b", line: "#2b1608", mark: "#ffe0a3", a: "#e8692c", b: "#f4eddc", motif: "none", tex: "wood", names: ["Orange", "White"] },
  regiment: { table: "#1f2f52", edge: "#132040", trim: "#d8b45a", board: "#efe6cf", alt: "#c9b98f", line: "#1f2f52", mark: "#d43d3d", a: "#26407a", b: "#c23434", motif: "star", tex: "none", names: ["Blue", "Red"] },
  paris:    { table: "#3d4f3a", edge: "#1f2a20", trim: "#d6c48a", board: "#e9dfc4", alt: "#d9ccaa", line: "#38422f", mark: "#cf5a2e", a: "#8a5a34", b: "#f5f1e6", motif: "leaf", tex: "none", names: ["Brown", "White"] },
  bengal:   { table: "#8c2f1b", edge: "#f3e4c4", trim: "#b8351f", board: "#f3e4c4", alt: "#ead6ac", line: "#8c2f1b", mark: "#1f7a6b", a: "#1f7a6b", b: "#d97b1f", motif: "leaf", tex: "cloth", names: ["Green", "Orange"] },
  maghreb:  { table: "#1a5c78", edge: "#0f3a4d", trim: "#f2c14e", board: "#e6c68d", alt: "#d9b576", line: "#7a3d1c", mark: "#ffffff", a: "#0f5e7a", b: "#c4502a", motif: "star", tex: "stone", names: ["Blue", "Red"] },
  sahel:    { table: "#b5642d", edge: "#5c2c12", trim: "#f0a63a", board: "#e3b26b", alt: "#d6a259", line: "#5c2c12", mark: "#fff1cf", a: "#2a2320", b: "#fbf3e1", motif: "tri", tex: "stone", names: ["Black", "White"] },
  hawaii:   { table: "#0e6a6f", edge: "#1c2024", trim: "#5fc4b8", board: "#4a4f55", alt: "#42474c", line: "#24282c", mark: "#ffd45c", a: "#16181a", b: "#f3ede0", motif: "wave", tex: "stone", names: ["Black", "White"] },
  java:     { table: "#3b2350", edge: "#2a1636", trim: "#e0a93b", board: "#e7cfa0", alt: "#d8bd88", line: "#5b2a45", mark: "#d43d5c", a: "#a32638", b: "#24344f", motif: "leaf", tex: "cloth", names: ["Red", "Blue"] },
  norse:    { table: "#223744", edge: "#3a2a1c", trim: "#9fb8c2", board: "#c8b08a", alt: "#a98d62", line: "#4d3a24", mark: "#fff1c4", a: "#2c2f36", b: "#f0e6d2", motif: "key", tex: "wood", names: ["Black", "White"] },
  egypt:    { table: "#1e6f87", edge: "#a5702c", trim: "#1c3f66", board: "#ecd9a5", alt: "#dfc88c", line: "#a5702c", mark: "#c4412c", a: "#1c5d8c", b: "#b8462b", motif: "wave", tex: "cloth", names: ["Blue", "Red"] },
  rome:     { table: "#7c2230", edge: "#cfc6b8", trim: "#7c2230", board: "#ece6da", alt: "#d9cfbf", line: "#8f8474", mark: "#c23434", a: "#8f1f2d", b: "#2f3640", motif: "key", tex: "stone", names: ["Red", "Grey"] },
  siam:     { table: "#6b1a3a", edge: "#3d0f22", trim: "#f0bd4a", board: "#d99a4e", alt: "#c98a3f", line: "#5a2412", mark: "#fff4d1", a: "#f8f1e1", b: "#2b1a1a", motif: "diamond", tex: "wood", names: ["White", "Black"] },
  persia:   { table: "#143d59", edge: "#8a5a1f", trim: "#f3dfae", board: "#efe0bd", alt: "#e4d1a4", line: "#b07b32", mark: "#2f8f83", a: "#f9f3e4", b: "#1f6d68", motif: "diamond", tex: "cloth", names: ["White", "Green"] },
  gupta:    { table: "#94401f", edge: "#5b1f12", trim: "#f4b942", board: "#f3cf8f", alt: "#eac07a", line: "#94401f", mark: "#fffaf0", a: "#fff8ea", b: "#7a1c2e", motif: "tri", tex: "cloth", names: ["White", "Maroon"] },
  china:    { table: "#5a1414", edge: "#2d0a0a", trim: "#e2b04a", board: "#f0d5a0", alt: "#e6c98f", line: "#7c3a1c", mark: "#2f8f6b", a: "#c32a22", b: "#1d1d1f", motif: "key", tex: "wood", names: ["Red", "Black"] },
  japan:    { table: "#2c3a33", edge: "#6d4a26", trim: "#c79a5c", board: "#e8bf7a", alt: "#e2b66e", line: "#4b331b", mark: "#c8402f", a: "#1c1c1e", b: "#faf6ec", motif: "none", tex: "wood", names: ["Black", "White"] },
  lab:      { table: "#1f4d3f", edge: "#123328", trim: "#7fd1a8", board: "#eef3e6", alt: "#5f9c7c", line: "#1f4d3f", mark: "#ffb347", a: "#ffffff", b: "#1c2b26", motif: "dots", tex: "none", names: ["White", "Black"] },
  dutch:    { table: "#1f4e8c", edge: "#5a3318", trim: "#f28c28", board: "#f1dcb4", alt: "#8a5228", line: "#5a3318", mark: "#ffd45c", a: "#fbf4e4", b: "#2a1a12", motif: "none", tex: "wood", names: ["White", "Black"] },
  brazil:   { table: "#0f6b4a", edge: "#0a3f2c", trim: "#ffd23f", board: "#fbe9b7", alt: "#1f8a5f", line: "#0a3f2c", mark: "#ffd23f", a: "#fff7df", b: "#1a3e8c", motif: "wave", tex: "none", names: ["White", "Blue"] },
  canada:   { table: "#8f1d22", edge: "#4a1013", trim: "#fff2e0", board: "#fbeedd", alt: "#b8433f", line: "#4a1013", mark: "#ffd45c", a: "#fff8ec", b: "#2b1414", motif: "leaf", tex: "wood", names: ["White", "Black"] },
  russia:   { table: "#26355c", edge: "#6e1f24", trim: "#f0c25a", board: "#f3dfb8", alt: "#a8332f", line: "#6e1f24", mark: "#ffe08a", a: "#fff6e3", b: "#191a20", motif: "diamond", tex: "wood", names: ["White", "Black"] },
  italy:    { table: "#2e5a3f", edge: "#3f2415", trim: "#d9b36a", board: "#f0e0c2", alt: "#6d7f5a", line: "#3f2415", mark: "#e2572e", a: "#fdf6e6", b: "#7a2621", motif: "leaf", tex: "stone", names: ["White", "Red"] },
  ottoman:  { table: "#0f5f73", edge: "#7a1f2c", trim: "#f3d27a", board: "#eed9ae", alt: "#e5cd9c", line: "#7a1f2c", mark: "#0f8f9c", a: "#fbf4e4", b: "#23262e", motif: "star", tex: "cloth", names: ["White", "Black"] },
  ceylon:   { table: "#1d5b52", edge: "#7d2d17", trim: "#ffc24a", board: "#e9a95a", alt: "#dd9b4b", line: "#7d2d17", mark: "#fff6dc", a: "#7d1f2f", b: "#f8eed8", motif: "leaf", tex: "wood", names: ["Maroon", "Ivory"] },
} satisfies Record<string, Look>;
export type LookName = keyof typeof LOOKS;
