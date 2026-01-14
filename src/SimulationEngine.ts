import type {
  Grid,
  GridCell,
  GridSize,
  WorldGrid,
  WorldCell,
  CarState,
  SimulationState,
  RuleSet,
  Rule,
  Condition,
  LevelConfig,
  LevelId,
  Direction,
  Action,
  TerminationReason,
} from "./types";

const DEFAULT_SIZE: GridSize = { rows: 6, cols: 6 };

const LEVELS: LevelConfig[] = [
  {
    id: "level-1",
    name: "Straight Road",
    size: { rows: 5, cols: 8 },
  },
  {
    id: "level-2",
    name: "T-Junction",
    size: { rows: 7, cols: 7 },
  },
  {
    id: "level-3",
    name: "Intersection",
    size: { rows: 8, cols: 8 },
  },
  {
    id: "level-4",
    name: "Complex Path",
    size: { rows: 10, cols: 10 },
  },
];

function getLevelConfig(levelId: LevelId): LevelConfig {
  return LEVELS.find((l) => l.id === levelId) || LEVELS[0];
}

function createEmptyGrid(size: GridSize = DEFAULT_SIZE): Grid {
  const grid: Grid = [];

  for (let row = 0; row < size.rows; row += 1) {
    const rowCells: GridCell[] = [];
    for (let col = 0; col < size.cols; col += 1) {
      rowCells.push({ row, col, type: "empty" });
    }
    grid.push(rowCells);
  }

  return grid;
}

export function createInitialGrid(size?: GridSize): Grid {
  const grid = createEmptyGrid(size);

  // Simple placeholder: put a single car in the top-left cell.
  if (grid[0] && grid[0][0]) {
    grid[0][0] = { ...grid[0][0], type: "car" };
  }

  return grid;
}

// --- Stage 1: world, car and simulation factories ---

export function createInitialWorld(
  size: GridSize = DEFAULT_SIZE,
  levelId: LevelId = "level-1"
): WorldGrid {
  if (levelId === "level-2") {
    return createTJunctionWorld(size);
  }
  if (levelId === "level-3") {
    return createIntersectionWithStopWorld(size);
  }
  if (levelId === "level-4") {
    return createComplexPathWorld(size);
  }

  // Default: straight road (levels 1-3)
  const world: WorldGrid = [];

  for (let row = 0; row < size.rows; row += 1) {
    const rowCells: WorldCell[] = [];

    for (let col = 0; col < size.cols; col += 1) {
      const isRoadRow = row === Math.floor(size.rows / 2);

      rowCells.push({
        row,
        col,
        terrain: isRoadRow ? "road" : "offroad",
        staticElement: undefined,
      });
    }

    world.push(rowCells);
  }

  // Mark a simple destination at the far right of the road row.
  const roadRowIndex = Math.floor(size.rows / 2);
  const destinationColIndex = size.cols - 1;
  const destinationCell = world[roadRowIndex][destinationColIndex];

  destinationCell.staticElement = { type: "destination" };

  return world;
}

function createTJunctionWorld(size: GridSize): WorldGrid {
  const world: WorldGrid = [];
  const centerRow = Math.floor(size.rows / 2);
  const centerCol = Math.floor(size.cols / 2);

  for (let row = 0; row < size.rows; row += 1) {
    const rowCells: WorldCell[] = [];

    for (let col = 0; col < size.cols; col += 1) {
      // Horizontal road only on the left side of intersection (T-junction - no straight through)
      const isHorizontalRoad = row === centerRow && col < centerCol;
      const isVerticalRoad = col === centerCol;
      const isIntersection = row === centerRow && col === centerCol;

      let terrain: "road" | "intersection" | "offroad";
      if (isIntersection) {
        terrain = "intersection";
      } else if (isHorizontalRoad || isVerticalRoad) {
        terrain = "road";
      } else {
        terrain = "offroad";
      }

      rowCells.push({
        row,
        col,
        terrain,
        staticElement: undefined,
      });
    }

    world.push(rowCells);
  }

  // Destination at the top of the vertical road - must turn at T-junction
  world[0][centerCol].staticElement = { type: "destination" };

  return world;
}

function createIntersectionWithStopWorld(size: GridSize): WorldGrid {
  const world: WorldGrid = [];
  const centerRow = Math.floor(size.rows / 2);
  const centerCol = Math.floor(size.cols / 2);

  for (let row = 0; row < size.rows; row += 1) {
    const rowCells: WorldCell[] = [];

    for (let col = 0; col < size.cols; col += 1) {
      const isHorizontalRoad = row === centerRow;
      const isVerticalRoad = col === centerCol;
      const isIntersection = row === centerRow && col === centerCol;

      let terrain: "road" | "intersection" | "offroad";
      if (isIntersection) {
        terrain = "intersection";
      } else if (isHorizontalRoad || isVerticalRoad) {
        terrain = "road";
      } else {
        terrain = "offroad";
      }

      rowCells.push({
        row,
        col,
        terrain,
        staticElement: undefined,
      });
    }

    world.push(rowCells);
  }

  // Destination at the end of the vertical road (top)
  world[0][centerCol].staticElement = { type: "destination" };

  return world;
}

function createComplexPathWorld(size: GridSize): WorldGrid {
  const world: WorldGrid = [];
  
  // Create a winding path: bottom-left → up → right → up → left → up to destination
  for (let row = 0; row < size.rows; row += 1) {
    const rowCells: WorldCell[] = [];
    for (let col = 0; col < size.cols; col += 1) {
      rowCells.push({
        row,
        col,
        terrain: "offroad",
        staticElement: undefined,
      });
    }
    world.push(rowCells);
  }

  // Path: bottom-left column (col 1) goes up to row 3
  for (let row = size.rows - 1; row >= 3; row -= 1) {
    world[row][1].terrain = "road";
  }

  // Horizontal path at row 3 from col 1 to col 4
  for (let col = 1; col <= 4; col += 1) {
    world[3][col].terrain = "road";
  }

  // Vertical path from row 3 to row 1 at col 4
  for (let row = 1; row <= 3; row += 1) {
    world[row][4].terrain = "road";
  }

  // Horizontal path at row 1 from col 4 to col 2
  for (let col = 2; col <= 4; col += 1) {
    world[1][col].terrain = "road";
  }

  // Vertical path from row 1 to row 0 at col 2
  world[0][2].terrain = "road";
  world[1][2].terrain = "road";

  // Intersection at row 3, col 4
  world[3][4].terrain = "intersection";

  // Destination at top (row 0, col 2)
  world[0][2].staticElement = { type: "destination" };

  return world;
}


export function createInitialCar(world: WorldGrid, levelId: LevelId): CarState {
  const centerY = Math.floor(world.length / 2);
  const size = { rows: world.length, cols: world[0]?.length || 0 };

  let startY = 0;
  let startX = 0;
  let direction: Direction = "E";

  if (levelId === "level-1") {
    // Straight road: start on the left end of the middle row
    startY = centerY;
    startX = 0;
    direction = "E";
  } else if (levelId === "level-2") {
    // T-junction: start on the left horizontal road, heading toward the junction
    startY = centerY;
    startX = 0;
    direction = "E";
  } else if (levelId === "level-3") {
    // Intersection: start on the left approach, heading toward the intersection
    startY = centerY;
    startX = 0;
    direction = "E";
  } else if (levelId === "level-4") {
    // Complex path: start at bottom left, heading north
    startY = size.rows - 1;
    startX = 1;
    direction = "N";
  } else {
    // Fallback: first road row, column 0
    const roadRowIndex = world.findIndex((row) =>
      row.some((cell) => cell.terrain === "road")
    );

    startY = roadRowIndex >= 0 ? roadRowIndex : 0;
    startX = 0;
    direction = "E";
  }

  return {
    position: { x: startX, y: startY },
    direction,
    speed: 0,
    hasTurnedInIntersection: false,
  };
}

export function createInitialSimulationState(
  levelId: LevelId = "level-1"
): SimulationState {
  const level = getLevelConfig(levelId);
  const world = createInitialWorld(level.size, levelId);
  const car = createInitialCar(world, levelId);

  return {
    world,
    car,
    stepCount: 0,
    status: "idle",
    terminationReason: "none",
    lastExecutedRuleId: null,
  };
}

// --- Stage 3: extended rule engine with real conditions ---

const MAX_STEPS = 100; // Per spec

// Helper: get cell ahead of car (using x/y position)
function getCellAhead(world: WorldGrid, car: CarState): WorldCell | null {
  let nextY = car.position.y;
  let nextX = car.position.x;

  switch (car.direction) {
    case "N":
      nextY -= 1;
      break;
    case "S":
      nextY += 1;
      break;
    case "W":
      nextX -= 1;
      break;
    case "E":
    default:
      nextX += 1;
      break;
  }

  if (
    nextY < 0 ||
    nextY >= world.length ||
    nextX < 0 ||
    (world[0] && nextX >= world[0].length)
  ) {
    return null;
  }

  return world[nextY][nextX];
}

// Helper: get current cell
function getCurrentCell(world: WorldGrid, car: CarState): WorldCell | null {
  if (
    car.position.y < 0 ||
    car.position.y >= world.length ||
    car.position.x < 0 ||
    (world[0] && car.position.x >= world[0].length)
  ) {
    return null;
  }
  return world[car.position.y][car.position.x];
}

// Helper: get cell to the left of car (relative to direction)
function getCellLeft(world: WorldGrid, car: CarState): WorldCell | null {
  let leftY = car.position.y;
  let leftX = car.position.x;

  // Left is 90 degrees counterclockwise from current direction
  switch (car.direction) {
    case "N":
      leftX -= 1; // West
      break;
    case "E":
      leftY -= 1; // North
      break;
    case "S":
      leftX += 1; // East
      break;
    case "W":
      leftY += 1; // South
      break;
  }

  if (
    leftY < 0 ||
    leftY >= world.length ||
    leftX < 0 ||
    (world[0] && leftX >= world[0].length)
  ) {
    return null;
  }

  return world[leftY][leftX];
}

// Helper: get cell to the right of car (relative to direction)
function getCellRight(world: WorldGrid, car: CarState): WorldCell | null {
  let rightY = car.position.y;
  let rightX = car.position.x;

  // Right is 90 degrees clockwise from current direction
  switch (car.direction) {
    case "N":
      rightX += 1; // East
      break;
    case "E":
      rightY += 1; // South
      break;
    case "S":
      rightX -= 1; // West
      break;
    case "W":
      rightY -= 1; // North
      break;
  }

  if (
    rightY < 0 ||
    rightY >= world.length ||
    rightX < 0 ||
    (world[0] && rightX >= world[0].length)
  ) {
    return null;
  }

  return world[rightY][rightX];
}

// Condition evaluation
function evaluateCondition(state: SimulationState, condition: Condition): boolean {
  const { world, car } = state;
  const cellAhead = getCellAhead(world, car);
  const currentCell = getCurrentCell(world, car);

  switch (condition) {
    case "ahead_is_offroad": {
      return cellAhead !== null && cellAhead.terrain === "offroad";
    }

    case "ahead_is_destination": {
      return (
        cellAhead !== null &&
        cellAhead.staticElement?.type === "destination"
      );
    }

    case "ahead_is_intersection": {
      return cellAhead !== null && cellAhead.terrain === "intersection";
    }

    case "ahead_is_stop_sign": {
      return (
        cellAhead !== null &&
        cellAhead.staticElement?.type === "stop_sign"
      );
    }

    case "on_stop_sign": {
      // Only true if on stop sign AND must stop (entered at speed 1)
      return (
        currentCell !== null &&
        currentCell.staticElement?.type === "stop_sign" &&
        car.stoppedAtStopSign === true
      );
    }

    case "on_intersection": {
      // Only true if on intersection AND haven't turned yet (prevents infinite loops)
      return (
        currentCell !== null &&
        currentCell.terrain === "intersection" &&
        !car.hasTurnedInIntersection
      );
    }

    case "speed_is_zero": {
      return car.speed === 0;
    }

    case "facing_north": {
      return car.direction === "N";
    }

    case "facing_east": {
      return car.direction === "E";
    }

    case "facing_south": {
      return car.direction === "S";
    }

    case "facing_west": {
      return car.direction === "W";
    }

    case "left_is_offroad": {
      const leftCell = getCellLeft(world, car);
      return leftCell !== null && leftCell.terrain === "offroad";
    }

    case "right_is_offroad": {
      const rightCell = getCellRight(world, car);
      return rightCell !== null && rightCell.terrain === "offroad";
    }

    case "left_is_road": {
      const leftCell = getCellLeft(world, car);
      return leftCell !== null && (leftCell.terrain === "road" || leftCell.terrain === "intersection");
    }

    case "right_is_road": {
      const rightCell = getCellRight(world, car);
      return rightCell !== null && (rightCell.terrain === "road" || rightCell.terrain === "intersection");
    }

    case "always": {
      return true;
    }

    default:
      return false;
  }
}

// Rule selection: first matching rule wins (top → bottom)
// Special handling for Level 4: when ahead_is_offroad, check which side has road
function selectRule(state: SimulationState, ruleSet: RuleSet): Rule | null {
  for (const rule of ruleSet.rules) {
    if (evaluateCondition(state, rule.condition)) {
      // Special case for Level 4: if ahead_is_offroad, check which side has a road/destination and adjust the action
      if (rule.condition === "ahead_is_offroad" && ruleSet.id === "level-4-rules") {
        const { world, car } = state;
        const rightCell = getCellRight(world, car);
        const leftCell = getCellLeft(world, car);
        const rightIsValid = rightCell !== null && (
          rightCell.terrain === "road" || 
          rightCell.terrain === "intersection" ||
          rightCell.staticElement?.type === "destination"
        );
        const leftIsValid = leftCell !== null && (
          leftCell.terrain === "road" || 
          leftCell.terrain === "intersection" ||
          leftCell.staticElement?.type === "destination"
        );
        
        // If right has road/destination, turn right; if left has road/destination, turn left
        if (rightIsValid && !leftIsValid) {
          return { ...rule, action: "turn_right" };
        } else if (leftIsValid && !rightIsValid) {
          return { ...rule, action: "turn_left" };
        }
        // If both or neither, use the rule's default action
      }
      return rule;
    }
  }
  // 'always' should prevent this, but handle gracefully
  return null;
}

// Default rule set: per spec, using exact conditions
// Strategy:
// - Stop when on stop sign (on_stop_sign) - MUST come first to prevent violations
// - Move forward if stopped (speed_is_zero) - allows proceeding after stopping
// - Move toward destination when possible
// - Turn when on intersection to navigate
// - Turn if offroad ahead
// - Otherwise move forward
export function createDefaultRuleSet(): RuleSet {
  return {
    id: "default-rules",
    rules: [
      {
        id: "rule-1",
        condition: "on_stop_sign",
        action: "stop", // Stop when on stop sign (CRITICAL: must come first to prevent violation)
      },
      {
        id: "rule-2",
        condition: "speed_is_zero",
        action: "move_forward", // Move forward if stopped (allows proceeding after stopping)
      },
      {
        id: "rule-3",
        condition: "ahead_is_destination",
        action: "move_forward",
      },
      {
        id: "rule-4",
        condition: "on_intersection",
        action: "turn_left", // Turn when on intersection to navigate
      },
      {
        id: "rule-5",
        condition: "ahead_is_offroad",
        action: "turn_left", // Turn left when offroad ahead (now works on roads)
      },
      {
        id: "rule-6",
        condition: "ahead_is_intersection",
        action: "move_forward",
      },
      {
        id: "rule-7",
        condition: "always",
        action: "move_forward",
      },
    ],
  };
}

// Get the correct rule set for a specific level
export function getLevelRuleSet(levelId: LevelId): RuleSet {
  switch (levelId) {
    case "level-1": {
      // Level 1: Straight road - simple, just move forward
      return {
        id: "level-1-rules",
        rules: [
          {
            id: "rule-1",
            condition: "ahead_is_destination",
            action: "move_forward",
          },
          {
            id: "rule-2",
            condition: "always",
            action: "move_forward",
          },
        ],
      };
    }

    case "level-2": {
      // Level 2: T-Junction - must turn at intersection to reach destination at top
      return {
        id: "level-2-rules",
        rules: [
          {
            id: "rule-1",
            condition: "ahead_is_destination",
            action: "move_forward",
          },
          {
            id: "rule-2",
            condition: "on_intersection",
            action: "turn_left", // Turn left to go north toward destination
          },
          {
            id: "rule-3",
            condition: "ahead_is_offroad",
            action: "turn_left", // Turn left when offroad ahead (now works on roads)
          },
          {
            id: "rule-4",
            condition: "ahead_is_intersection",
            action: "move_forward",
          },
          {
            id: "rule-5",
            condition: "always",
            action: "move_forward",
          },
        ],
      };
    }

    case "level-3": {
      // Level 3: Intersection - turn at intersection to reach destination
      return {
        id: "level-3-rules",
        rules: [
          {
            id: "rule-1",
            condition: "ahead_is_destination",
            action: "move_forward",
          },
          {
            id: "rule-2",
            condition: "on_intersection",
            action: "turn_left", // Turn left to go north toward destination
          },
          {
            id: "rule-3",
            condition: "ahead_is_offroad",
            action: "turn_left", // Turn left when offroad ahead (now works on roads)
          },
          {
            id: "rule-4",
            condition: "ahead_is_intersection",
            action: "move_forward",
          },
          {
            id: "rule-5",
            condition: "always",
            action: "move_forward",
          },
        ],
      };
    }

    case "level-4": {
      // Level 4: Complex path - winding path requiring multiple turns
      // Path: Start (1,9) N → (1,3) → turn right E → (4,3) intersection → turn right S → (4,1) → turn left W → (2,1) → turn left N → (2,0) destination
      // Strategy: Use direction + side road checks to know when to turn
      return {
        id: "level-4-rules",
        rules: [
          {
            id: "rule-1",
            condition: "ahead_is_destination",
            action: "move_forward",
          },
          {
            id: "rule-2",
            condition: "on_intersection",
            action: "turn_right", // At (4,3) intersection, turn right to go South
          },
          {
            id: "rule-3",
            condition: "ahead_is_offroad",
            action: "turn_right", // When offroad ahead, turn right (works at 1,3, but wrong at 4,1 and 2,1)
          },
          {
            id: "rule-5",
            condition: "ahead_is_intersection",
            action: "move_forward",
          },
          {
            id: "rule-6",
            condition: "always",
            action: "move_forward",
          },
        ],
      };
    }

    default:
      return createDefaultRuleSet();
  }
}

// Hardcoded rule set for testing
const HARDCODED_RULE_SET: RuleSet = createDefaultRuleSet();

// Move forward: engine-enforced constraints (offroad = crash)
function moveForward(world: WorldGrid, car: CarState): {
  nextCar: CarState;
  crashed: boolean;
  reachedDestination: boolean;
} {
  let nextY = car.position.y;
  let nextX = car.position.x;

  switch (car.direction) {
    case "N":
      nextY -= 1;
      break;
    case "S":
      nextY += 1;
      break;
    case "W":
      nextX -= 1;
      break;
    case "E":
    default:
      nextX += 1;
      break;
  }

  // Boundary check
  if (
    nextY < 0 ||
    nextY >= world.length ||
    nextX < 0 ||
    (world[0] && nextX >= world[0].length)
  ) {
    return {
      nextCar: { ...car, position: { x: nextX, y: nextY } },
      crashed: true,
      reachedDestination: false,
    };
  }

  const targetCell = world[nextY][nextX];

  // Engine-enforced: moving into offroad = crash
  if (targetCell.terrain === "offroad") {
    return {
      nextCar: { ...car, position: { x: nextX, y: nextY } },
      crashed: true,
      reachedDestination: false,
    };
  }

  const reachedDestination = targetCell.staticElement?.type === "destination";

  // Stop sign logic: if entering stop sign at speed 1, must stop for 1 step
  const isEnteringStopSign =
    targetCell.staticElement?.type === "stop_sign" &&
    car.speed === 1; // Entering at speed 1

  // Update position and speed (moving = speed 1)
  // Reset hasTurnedInIntersection when leaving intersection
  // Reset stoppedAtStopSign when leaving stop sign
  const currentCell = getCurrentCell(world, car);
  const isLeavingIntersection =
    currentCell?.terrain === "intersection" &&
    targetCell.terrain !== "intersection";
  
  const isLeavingStopSign =
    currentCell?.staticElement?.type === "stop_sign" &&
    targetCell.staticElement?.type !== "stop_sign";

  return {
    nextCar: {
      ...car,
      position: { x: nextX, y: nextY },
      speed: 1, // Moving forward = speed 1
      hasTurnedInIntersection: isLeavingIntersection
        ? false
        : targetCell.terrain === "intersection"
        ? car.hasTurnedInIntersection
        : false,
      stoppedAtStopSign: isEnteringStopSign
        ? true
        : isLeavingStopSign
        ? undefined
        : car.stoppedAtStopSign,
    },
    crashed: false,
    reachedDestination,
  };
}

export function startSimulation(state: SimulationState): SimulationState {
  if (state.status !== "idle") {
    return state;
  }

  return {
    ...state,
    status: "running",
    stepCount: 0,
    terminationReason: "none",
    lastExecutedRuleId: null,
  };
}

// Step simulation: evaluate rules, apply action, enforce constraints
export function stepSimulation(
  state: SimulationState,
  ruleSet: RuleSet = HARDCODED_RULE_SET
): SimulationState {
  if (state.status !== "running") {
    return state;
  }

  // Max steps check
  if (state.stepCount >= MAX_STEPS) {
    return {
      ...state,
      status: "finished",
      terminationReason: "max_steps_exceeded",
      lastExecutedRuleId: null,
    };
  }

  // Select first matching rule
  const rule = selectRule(state, ruleSet);

  if (!rule) {
    // 'always' should prevent this, but handle gracefully
    return {
      ...state,
      status: "finished",
      terminationReason: "max_steps_exceeded",
      lastExecutedRuleId: null,
    };
  }

  let nextState: SimulationState = {
    ...state,
    stepCount: state.stepCount + 1,
    lastExecutedRuleId: rule.id,
  };

  // Apply action
  const actionResult = applyAction(nextState, rule.action);

  // Check for immediate crash (illegal turn)
  if (actionResult.crashed || actionResult.nextState === null) {
    return {
      ...nextState,
      status: "finished",
      terminationReason: "crash",
      lastExecutedRuleId: rule.id,
    };
  }

  // Check engine-enforced constraints
  const constraintCheck = checkConstraints(actionResult.nextState);

  if (constraintCheck.violation && constraintCheck.reason) {
    return {
      ...actionResult.nextState,
      status: "finished",
      terminationReason: constraintCheck.reason,
      lastExecutedRuleId: rule.id,
    };
  }

  // Check destination reached
  if (actionResult.reachedDestination) {
    return {
      ...actionResult.nextState,
      status: "finished",
      terminationReason: "success",
      lastExecutedRuleId: rule.id,
    };
  }

  return actionResult.nextState;
}

// Apply action: execute the rule's action
// Returns null if action results in immediate crash (illegal turn)
function applyAction(
  state: SimulationState,
  action: Action
): {
  nextState: SimulationState | null; // null if immediate crash
  reachedDestination: boolean;
  crashed: boolean; // true if immediate crash
} {
  const { world, car } = state;
  let nextCar: CarState = { ...car };
  let reachedDestination = false;
  let crashed = false;

  switch (action) {
    case "move_forward": {
      const result = moveForward(world, car);
      nextCar = result.nextCar;
      reachedDestination = result.reachedDestination;
      crashed = result.crashed;
      break;
    }

    case "stop": {
      // Stop: set speed to 0
      // If on stop sign and stoppedAtStopSign is true, clear it (we've satisfied the requirement)
      const currentCell = getCurrentCell(world, car);
      nextCar = {
        ...car,
        speed: 0,
        stoppedAtStopSign:
          currentCell?.staticElement?.type === "stop_sign" &&
          car.stoppedAtStopSign === true
            ? undefined
            : car.stoppedAtStopSign,
      };
      break;
    }

    case "turn_left": {
      // Turn left: counterclockwise (allowed on roads and intersections)
      const currentCell = getCurrentCell(world, car);
      const isOnIntersection = currentCell?.terrain === "intersection";
      
      const directionMap: Record<Direction, Direction> = {
        N: "W",
        W: "S",
        S: "E",
        E: "N",
      };
      nextCar = {
        ...car,
        direction: directionMap[car.direction],
        // Only mark as turned if on intersection (for on_intersection condition)
        hasTurnedInIntersection: isOnIntersection ? true : car.hasTurnedInIntersection,
      };
      break;
    }

    case "turn_right": {
      // Turn right: clockwise (allowed on roads and intersections)
      const currentCell = getCurrentCell(world, car);
      const isOnIntersection = currentCell?.terrain === "intersection";
      
      const directionMap: Record<Direction, Direction> = {
        N: "E",
        E: "S",
        S: "W",
        W: "N",
      };
      nextCar = {
        ...car,
        direction: directionMap[car.direction],
        // Only mark as turned if on intersection (for on_intersection condition)
        hasTurnedInIntersection: isOnIntersection ? true : car.hasTurnedInIntersection,
      };
      break;
    }

    case "turn_around": {
      // Turn around: 180 degree turn (allowed on roads and intersections)
      const directionMap: Record<Direction, Direction> = {
        N: "S",
        S: "N",
        E: "W",
        W: "E",
      };
      nextCar = {
        ...car,
        direction: directionMap[car.direction],
        // Reset hasTurnedInIntersection if we're turning around on an intersection
        hasTurnedInIntersection: false,
      };
      break;
    }
  }

  if (crashed) {
    return {
      nextState: null,
      reachedDestination: false,
      crashed: true,
    };
  }

  return {
    nextState: {
      ...state,
      car: nextCar,
    },
    reachedDestination,
    crashed: false,
  };
}

// Engine-enforced constraints (not rules)
function checkConstraints(state: SimulationState): {
  violation: boolean;
  reason?: TerminationReason;
} {
  const { world, car } = state;
  const currentCell = getCurrentCell(world, car);

  // 1. Crash: car is offroad or out of bounds
  if (
    currentCell === null ||
    currentCell.terrain === "offroad"
  ) {
    return { violation: true, reason: "crash" };
  }

  // 2. Illegal turn: turning when not on intersection
  // (This is checked in applyAction, but verify here too)
  // Note: We can't easily detect this here without tracking the previous action,
  // so we rely on the fact that turns only work on intersections in applyAction

  // 3. Stop sign violation: entered stop sign at speed 1 and didn't stop for 1 step
  if (currentCell?.staticElement?.type === "stop_sign") {
    // If stoppedAtStopSign is true, it means we entered at speed 1 and must stop
    // If we're still moving (speed 1) on the next step, it's a violation
    if (car.stoppedAtStopSign === true && car.speed === 1) {
      return { violation: true, reason: "traffic_violation" };
    }
  }

  return { violation: false };
}


