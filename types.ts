export enum EntityType {
  WANDERER = 'WANDERER',
  SEEKER = 'SEEKER',
  ORBITER = 'ORBITER',
  REPULSOR = 'REPULSOR',
  ARCHITECT_NODE = 'ARCHITECT_NODE' // New entity representing the AI's direct intervention
}

export enum VisualMode {
  NEON = 'NEON',       // Additive blending, glowing lines
  ORGANIC = 'ORGANIC', // Soft fills, cellular look
  WIREFRAME = 'WIREFRAME', // Rigid lines, technical
  GLYPH = 'GLYPH'      // Particles render as data points
}

export interface InteractionRule {
  source: EntityType;
  target: EntityType;
  action: 'ATTRACT' | 'REPEL' | 'ORBIT' | 'IGNORE';
  strength: number; // 0 to 1
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  type: EntityType;
  life: number;
  maxSpeed: number;
  connections: string[]; // List of connected particle IDs for geometry building
}

export interface UniverseConfig {
  friction: number;
  connectionDistance: number;
  chaosLevel: number;
  colorPalette: string[];
  spawnRate: number;
  visualMode: VisualMode;
  interactionMatrix: InteractionRule[]; // The "Code" of the universe
  zoom: number; // Camera zoom level
  decayRate: number; // How fast particles die (Entropy)
}

export interface ArchitectDecision {
  eraName: string;
  thoughtProcess: string;
  configUpdates: Partial<UniverseConfig>;
  event: 'BIG_BANG' | 'HEAT_DEATH' | 'CRYSTALLIZE' | 'SCRAMBLE_PHYSICS' | 'NONE';
  aiCursorTarget: { x: number, y: number } | null; // Where the AI wants to focus its attention
}

export interface SimulationStats {
  particleCount: number;
  structureCount: number; // How many geometric shapes formed
  energy: number;
  elapsedTime: number;
}