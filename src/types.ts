// Grid types (Stage 1)
export interface GridSize {
  rows: number;
  cols: number;
}

export interface GridCell {
  row: number;
  col: number;
  type: "empty" | "car";
}

export type Grid = GridCell[][];

// World types (Stage 2+)
export type Terrain = "road" | "intersection" | "offroad";

export type Direction = "N" | "E" | "S" | "W";

export type StaticElementType = "stop_sign" | "destination";

export interface BaseStaticElement {
  type: StaticElementType;
}

export interface StopSignElement extends BaseStaticElement {
  type: "stop_sign";
}

export interface DestinationElement extends BaseStaticElement {
  type: "destination";
}

export type StaticElement = StopSignElement | DestinationElement;

export interface WorldCell {
  row: number;
  col: number;
  terrain: Terrain;
  staticElement?: StaticElement;
}

export type WorldGrid = WorldCell[][];

// Car state
export interface CarState {
  position: { x: number; y: number };
  direction: Direction;
  speed: 0 | 1;
  stoppedAtStopSign?: boolean; // true if car entered stop sign at speed 1 and must stop
  hasTurnedInIntersection?: boolean; // true if car has turned on current intersection cell
}

// Simulation state
export type SimulationStatus = "idle" | "running" | "finished";

export type TerminationReason =
  | "none"
  | "success"
  | "crash"
  | "traffic_violation"
  | "max_steps_exceeded";

export interface SimulationState {
  world: WorldGrid;
  car: CarState;
  stepCount: number;
  status: SimulationStatus;
  terminationReason: TerminationReason;
  lastExecutedRuleId: string | null;
}

// Rule system
export type Condition =
  | "ahead_is_offroad"
  | "ahead_is_destination"
  | "ahead_is_intersection"
  | "ahead_is_stop_sign"
  | "on_stop_sign"
  | "on_intersection"
  | "speed_is_zero"
  | "facing_north"
  | "facing_east"
  | "facing_south"
  | "facing_west"
  | "left_is_offroad"
  | "right_is_offroad"
  | "left_is_road"
  | "right_is_road"
  | "always";

export type Action = "move_forward" | "turn_left" | "turn_right" | "turn_around" | "stop";

export interface Rule {
  id: string;
  condition: Condition;
  action: Action;
}

export interface RuleSet {
  id: string;
  rules: Rule[];
}

// Level system
export type LevelId = "level-1" | "level-2" | "level-3" | "level-4";

export interface LevelConfig {
  id: LevelId;
  name: string;
  size: GridSize;
}

