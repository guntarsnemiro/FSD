import { useState } from "react";
import type {
  SimulationState,
  RuleSet,
  Rule,
  Condition,
  Action,
  LevelId,
  Direction,
} from "./types";
import {
  createInitialSimulationState,
  startSimulation,
  stepSimulation,
  createDefaultRuleSet,
  getLevelRuleSet,
} from "./SimulationEngine";

export function App() {
  const [selectedLevel, setSelectedLevel] = useState<LevelId>("level-1");
  const [simulation, setSimulation] = useState<SimulationState>(
    () => createInitialSimulationState("level-1")
  );
  const [ruleSet, setRuleSet] = useState<RuleSet>(() => createDefaultRuleSet());

  const grid = simulation.world;

  const handleStart = () => {
    setSimulation((current) => {
      if (current.status === "idle") {
        const started = startSimulation(current);
        return stepSimulation(started, ruleSet);
      }

      if (current.status === "running") {
        return stepSimulation(current, ruleSet);
      }

      return current;
    });
  };

  const handleReset = () => {
    setSimulation(createInitialSimulationState(selectedLevel));
  };

  const canEditRules = simulation.status === "idle" || simulation.status === "finished";

  const updateRuleCondition = (ruleId: string, condition: Condition) => {
    if (!canEditRules) return;
    setRuleSet((current) => ({
      ...current,
      rules: current.rules.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              condition,
            }
          : rule
      ),
    }));
  };

  const updateRuleAction = (ruleId: string, action: Action) => {
    if (!canEditRules) return;
    setRuleSet((current) => ({
      ...current,
      rules: current.rules.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              action,
            }
          : rule
      ),
    }));
  };

  const addRule = () => {
    if (!canEditRules) return;
    setRuleSet((current) => {
      // Generate unique ID based on timestamp to avoid conflicts
      return {
        ...current,
        rules: [
          ...current.rules,
          {
            id: `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            condition: "always",
            action: "move_forward",
          },
        ],
      };
    });
  };

  const insertRuleAfter = (afterRuleId: string) => {
    if (!canEditRules) return;
    setRuleSet((current) => {
      const afterIndex = current.rules.findIndex((r) => r.id === afterRuleId);
      if (afterIndex === -1) return current;
      
      // Generate unique ID based on timestamp to avoid conflicts
      const newRule: Rule = {
        id: `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        condition: "always",
        action: "move_forward",
      };
      
      const newRules = [...current.rules];
      newRules.splice(afterIndex + 1, 0, newRule);
      
      return {
        ...current,
        rules: newRules,
      };
    });
  };

  const insertRuleBefore = (beforeRuleId: string) => {
    if (!canEditRules) return;
    setRuleSet((current) => {
      const beforeIndex = current.rules.findIndex((r) => r.id === beforeRuleId);
      if (beforeIndex === -1) return current;
      
      // Generate unique ID based on timestamp to avoid conflicts
      const newRule: Rule = {
        id: `rule-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        condition: "always",
        action: "move_forward",
      };
      
      const newRules = [...current.rules];
      newRules.splice(beforeIndex, 0, newRule);
      
      return {
        ...current,
        rules: newRules,
      };
    });
  };

  const removeRule = (ruleId: string) => {
    if (!canEditRules) return;
    setRuleSet((current) => {
      // Prevent deleting the last rule (need at least one fallback)
      if (current.rules.length <= 1) return current;
      
      return {
        ...current,
        rules: current.rules.filter((rule) => rule.id !== ruleId),
      };
    });
  };

  const resetRulesToDefault = () => {
    if (!canEditRules) return;
    setRuleSet(createDefaultRuleSet());
  };

  const setCorrectRulesForLevel = () => {
    if (!canEditRules) return;
    setRuleSet(getLevelRuleSet(selectedLevel));
  };

  const handleLevelChange = (levelId: LevelId) => {
    setSelectedLevel(levelId);
    setSimulation(createInitialSimulationState(levelId));
  };

  return (
    <div
      style={{
        padding: "24px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif",
        maxWidth: "1400px",
        margin: "0 auto",
        backgroundColor: "#000000",
        minHeight: "100vh",
        color: "#ffffff",
      }}
    >
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: "32px",
      }}>
        <img 
          src="/logo.svg" 
          alt="StartSchool" 
          style={{
            height: "50px",
            width: "auto",
          }}
          onError={(e) => {
            // Fallback if logo doesn't load
            const target = e.target as HTMLImageElement;
            target.style.display = "none";
            if (target.nextSibling) return;
            const fallback = document.createElement("div");
            fallback.textContent = "StartSchool™";
            fallback.style.cssText = "font-size: 36px; font-weight: bold; color: #FF69B4;";
            target.parentNode?.appendChild(fallback);
          }}
        />
      </div>
      <h1 style={{ 
        marginBottom: "12px", 
        fontSize: "32px",
        fontWeight: "600",
        color: "#ffffff",
        textAlign: "center",
      }}>Autonomous Drive</h1>
      
      <p style={{
        marginBottom: "24px",
        fontSize: "16px",
        color: "#FF69B4",
        textAlign: "center",
        maxWidth: "600px",
        marginLeft: "auto",
        marginRight: "auto",
        lineHeight: "1.5",
      }}>
        Program your car's rules to navigate from start to destination. Use conditions and actions to create a rule set that guides the car safely to the finish line. Win by reaching the destination without crashing!
      </p>

      <div style={{ 
        marginBottom: "24px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px",
      }}>
        <label style={{ 
          fontSize: "14px",
          fontWeight: "500",
          color: "#ffffff",
        }}>Level:</label>
        <select
          value={selectedLevel}
          onChange={(e) => handleLevelChange(e.target.value as LevelId)}
          disabled={simulation.status === "running"}
          style={{
            padding: "8px 12px",
            fontSize: "14px",
            border: "1px solid #FF69B4",
            borderRadius: "6px",
            backgroundColor: "#000000",
            color: "#ffffff",
            cursor: simulation.status === "running" ? "not-allowed" : "pointer",
            outline: "none",
          }}
        >
          <option value="level-1" style={{ backgroundColor: "#000000", color: "#ffffff" }}>Level 1: Straight Road</option>
          <option value="level-2" style={{ backgroundColor: "#000000", color: "#ffffff" }}>Level 2: T-Junction</option>
          <option value="level-3" style={{ backgroundColor: "#000000", color: "#ffffff" }}>Level 3: Intersection</option>
          <option value="level-4" style={{ backgroundColor: "#000000", color: "#ffffff" }}>Level 4: Complex Path</option>
        </select>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        gap: "24px",
        marginBottom: "24px",
        flexWrap: "wrap",
      }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${grid[0]?.length || 0}, 40px)`,
            gap: "3px",
            border: "3px solid #FF69B4",
            padding: "8px",
            backgroundColor: "#1a1a1a",
            borderRadius: "8px",
            boxShadow: "0 4px 6px rgba(255, 105, 180, 0.3), 0 2px 4px rgba(255, 105, 180, 0.2)",
            width: "fit-content",
          }}
        >
        {grid.map((row) =>
          row.map((cell) => {
            const isCarHere =
              simulation.car.position.x === cell.col &&
              simulation.car.position.y === cell.row;

            let cellContent = "";
            let backgroundColor = "#fff";

            if (isCarHere) {
              // Show pink car with direction indicator
              const directionSymbols: Record<Direction, string> = {
                N: "↑",
                E: "→",
                S: "↓",
                W: "←",
              };
              cellContent = `🚗${directionSymbols[simulation.car.direction]}`;
              // If car is on a stop sign, show both
              if (cell.staticElement?.type === "stop_sign") {
                cellContent = `🚗${directionSymbols[simulation.car.direction]}🛑`;
              }
            } else if (cell.staticElement) {
              if (cell.staticElement.type === "destination") {
                cellContent = "🏁";
                backgroundColor = "#2ecc71";
              } else if (cell.staticElement.type === "stop_sign") {
                cellContent = "🛑"; // Red stop sign emoji
                backgroundColor = "#e74c3c"; // Red background for stop sign
              }
            }

            if (cell.terrain === "intersection") {
              backgroundColor = backgroundColor === "#fff" ? "#FF69B4" : backgroundColor;
            } else if (cell.terrain === "road") {
              backgroundColor = backgroundColor === "#fff" ? "#2a2a2a" : backgroundColor;
            }

            return (
              <div
                key={`${cell.row}-${cell.col}`}
                style={{
                  width: "40px",
                  height: "40px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #FF69B4",
                  backgroundColor,
                  fontSize: "22px",
                  fontWeight: "bold",
                  borderRadius: "4px",
                  boxShadow: isCarHere ? "0 2px 4px rgba(255, 105, 180, 0.5)" : "0 1px 2px rgba(255, 105, 180, 0.3)",
                  transition: "all 0.2s ease",
                  color: cell.terrain === "offroad" ? "#666" : "#ffffff",
                  filter: isCarHere ? "hue-rotate(300deg) saturate(2)" : "none",
                }}
                title={`${cell.terrain}${cell.staticElement ? ` - ${cell.staticElement.type}` : ""}`}
              >
                {cellContent}
              </div>
            );
          })
        )}
        </div>

        <div style={{ 
          padding: "16px",
          backgroundColor: "#1a1a1a",
          borderRadius: "8px",
          boxShadow: "0 2px 4px rgba(255, 105, 180, 0.2)",
          border: "1px solid #FF69B4",
          minWidth: "200px",
          flex: "0 0 auto",
        }}>
          <div style={{ 
            marginBottom: "8px",
            fontSize: "16px",
            color: "#ffffff",
          }}>
            <strong>Status:</strong> <span style={{
              padding: "4px 8px",
              borderRadius: "4px",
              backgroundColor: simulation.status === "running" ? "#FF69B4" : 
                             simulation.status === "finished" ? "#666" : "#2ecc71",
              color: "white",
              fontSize: "12px",
              fontWeight: "600",
              textTransform: "uppercase",
            }}>{simulation.status}</span>
          </div>
          {simulation.status === "finished" && (
            <>
              <div style={{ marginTop: "8px", fontSize: "14px", color: "#ffffff" }}>
                <strong>Steps:</strong> {simulation.stepCount}
              </div>
              <div style={{ marginTop: "4px", fontSize: "14px", color: "#ffffff" }}>
                <strong>Last rule:</strong> {simulation.lastExecutedRuleId || "none"}
              </div>
              <div style={{ 
                marginTop: "4px", 
                fontSize: "14px",
                color: simulation.terminationReason === "success" ? "#2ecc71" : "#FF69B4",
                fontWeight: "600",
              }}>
                <strong>Result:</strong> {simulation.terminationReason}
              </div>
            </>
          )}
          {simulation.status === "running" && (
            <div style={{ marginTop: "8px", fontSize: "14px", color: "#ffffff" }}>
              <strong>Steps:</strong> {simulation.stepCount}
              {simulation.lastExecutedRuleId && (
                <>
                  {" "}
                  | <strong>Last rule:</strong> {simulation.lastExecutedRuleId}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div style={{ 
        marginBottom: "24px",
        padding: "20px",
        backgroundColor: "#1a1a1a",
        borderRadius: "8px",
        boxShadow: "0 2px 4px rgba(255, 105, 180, 0.2)",
        border: "1px solid #FF69B4",
        maxWidth: "800px",
        marginLeft: "auto",
        marginRight: "auto",
      }}>
        <h3 style={{ 
          marginTop: "0",
          marginBottom: "16px",
          fontSize: "20px",
          fontWeight: "600",
          color: "#FF69B4",
        }}>Rules</h3>
        <div style={{ marginBottom: "12px" }}>
          {ruleSet.rules.map((rule, index) => {
            const isHighlighted = simulation.lastExecutedRuleId === rule.id;
            return (
              <div
                key={rule.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "4px",
                  padding: "4px",
                  backgroundColor: isHighlighted ? "#FF69B4" : "transparent",
                  border: isHighlighted ? "2px solid #FF69B4" : "none",
                  color: isHighlighted ? "#000000" : "#ffffff",
                }}
              >
                <span style={{ minWidth: "60px", fontSize: "12px", color: "#ffffff" }}>
                  Rule {index + 1}:
                </span>
                <select
                  value={rule.condition}
                  onChange={(event) =>
                    updateRuleCondition(
                      rule.id,
                      event.target.value as Condition
                    )
                  }
                  disabled={!canEditRules}
                  style={{ 
                    flex: 1, 
                    fontSize: "12px", 
                    padding: "4px 8px",
                    border: "1px solid #FF69B4",
                    borderRadius: "4px",
                    backgroundColor: "#000000",
                    color: "#ffffff",
                    opacity: canEditRules ? 1 : 0.5,
                    cursor: canEditRules ? "pointer" : "not-allowed",
                  }}
                >
                  <option value="ahead_is_offroad" style={{ backgroundColor: "#000000", color: "#ffffff" }}>ahead_is_offroad</option>
                  <option value="ahead_is_destination" style={{ backgroundColor: "#000000", color: "#ffffff" }}>ahead_is_destination</option>
                  <option value="ahead_is_intersection" style={{ backgroundColor: "#000000", color: "#ffffff" }}>ahead_is_intersection</option>
                  <option value="ahead_is_stop_sign" style={{ backgroundColor: "#000000", color: "#ffffff" }}>ahead_is_stop_sign</option>
                  <option value="on_stop_sign" style={{ backgroundColor: "#000000", color: "#ffffff" }}>on_stop_sign</option>
                  <option value="on_intersection" style={{ backgroundColor: "#000000", color: "#ffffff" }}>on_intersection</option>
                  <option value="speed_is_zero" style={{ backgroundColor: "#000000", color: "#ffffff" }}>speed_is_zero</option>
                  <option value="facing_north" style={{ backgroundColor: "#000000", color: "#ffffff" }}>facing_north</option>
                  <option value="facing_east" style={{ backgroundColor: "#000000", color: "#ffffff" }}>facing_east</option>
                  <option value="facing_south" style={{ backgroundColor: "#000000", color: "#ffffff" }}>facing_south</option>
                  <option value="facing_west" style={{ backgroundColor: "#000000", color: "#ffffff" }}>facing_west</option>
                  <option value="left_is_offroad" style={{ backgroundColor: "#000000", color: "#ffffff" }}>left_is_offroad</option>
                  <option value="right_is_offroad" style={{ backgroundColor: "#000000", color: "#ffffff" }}>right_is_offroad</option>
                  <option value="left_is_road" style={{ backgroundColor: "#000000", color: "#ffffff" }}>left_is_road</option>
                  <option value="right_is_road" style={{ backgroundColor: "#000000", color: "#ffffff" }}>right_is_road</option>
                  <option value="always" style={{ backgroundColor: "#000000", color: "#ffffff" }}>always</option>
                </select>
                <span style={{ fontSize: "12px", color: "#FF69B4" }}>→</span>
                <select
                  value={rule.action}
                  onChange={(event) =>
                    updateRuleAction(rule.id, event.target.value as Action)
                  }
                  disabled={!canEditRules}
                  style={{ 
                    flex: 1, 
                    fontSize: "12px", 
                    padding: "4px 8px",
                    border: "1px solid #FF69B4",
                    borderRadius: "4px",
                    backgroundColor: "#000000",
                    color: "#ffffff",
                    opacity: canEditRules ? 1 : 0.5,
                    cursor: canEditRules ? "pointer" : "not-allowed",
                  }}
                >
                  <option value="move_forward" style={{ backgroundColor: "#000000", color: "#ffffff" }}>move_forward</option>
                  <option value="turn_left" style={{ backgroundColor: "#000000", color: "#ffffff" }}>turn_left</option>
                  <option value="turn_right" style={{ backgroundColor: "#000000", color: "#ffffff" }}>turn_right</option>
                  <option value="turn_around" style={{ backgroundColor: "#000000", color: "#ffffff" }}>turn_around</option>
                  <option value="stop" style={{ backgroundColor: "#000000", color: "#ffffff" }}>stop</option>
                </select>
                <div style={{ display: "flex", gap: "2px" }}>
                  <button
                    type="button"
                    onClick={() => insertRuleBefore(rule.id)}
                    disabled={!canEditRules}
                    style={{
                      fontSize: "12px",
                      padding: "4px 8px",
                      border: "1px solid #FF69B4",
                      borderRadius: "4px",
                      backgroundColor: "#000000",
                      color: "#FF69B4",
                      cursor: canEditRules ? "pointer" : "not-allowed",
                      opacity: canEditRules ? 1 : 0.5,
                    }}
                    title="Insert rule above"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => insertRuleAfter(rule.id)}
                    disabled={!canEditRules}
                    style={{
                      fontSize: "12px",
                      padding: "4px 8px",
                      border: "1px solid #FF69B4",
                      borderRadius: "4px",
                      backgroundColor: "#000000",
                      color: "#FF69B4",
                      cursor: canEditRules ? "pointer" : "not-allowed",
                      opacity: canEditRules ? 1 : 0.5,
                    }}
                    title="Insert rule below"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    disabled={!canEditRules || ruleSet.rules.length <= 1}
                    style={{
                      fontSize: "12px",
                      padding: "4px 8px",
                      border: "1px solid #FF69B4",
                      borderRadius: "4px",
                      backgroundColor: "#FF69B4",
                      color: "#000000",
                      cursor: canEditRules && ruleSet.rules.length > 1 ? "pointer" : "not-allowed",
                      opacity: canEditRules && ruleSet.rules.length > 1 ? 1 : 0.5,
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={addRule}
            disabled={!canEditRules}
            style={{
              fontSize: "13px",
              padding: "8px 16px",
              border: "1px solid #FF69B4",
              borderRadius: "6px",
              backgroundColor: "#FF69B4",
              color: "#000000",
              cursor: canEditRules ? "pointer" : "not-allowed",
              opacity: canEditRules ? 1 : 0.5,
              fontWeight: "500",
            }}
          >
            + Add rule
          </button>
          <button
            type="button"
            onClick={resetRulesToDefault}
            disabled={!canEditRules}
            style={{
              fontSize: "13px",
              padding: "8px 16px",
              border: "1px solid #FF69B4",
              borderRadius: "6px",
              backgroundColor: "#000000",
              color: "#FF69B4",
              cursor: canEditRules ? "pointer" : "not-allowed",
              opacity: canEditRules ? 1 : 0.5,
              fontWeight: "500",
            }}
          >
            Reset to default
          </button>
          <button
            type="button"
            onClick={setCorrectRulesForLevel}
            disabled={!canEditRules}
            style={{
              fontSize: "13px",
              padding: "8px 16px",
              border: "1px solid #FF69B4",
              borderRadius: "6px",
              backgroundColor: "#FF69B4",
              color: "#000000",
              cursor: canEditRules ? "pointer" : "not-allowed",
              opacity: canEditRules ? 1 : 0.5,
              fontWeight: "500",
            }}
          >
            ✓ Set correct rules
          </button>
        </div>
        {!canEditRules && (
          <div style={{ fontSize: "11px", color: "#FF69B4", marginTop: "4px" }}>
            Rules cannot be edited while simulation is running
          </div>
        )}
      </div>

      <div style={{ 
        display: "flex", 
        gap: "12px",
        justifyContent: "center",
        marginTop: "24px",
      }}>
        <button
          type="button"
          onClick={handleStart}
          disabled={simulation.status === "finished"}
          style={{
            fontSize: "16px",
            padding: "12px 24px",
            border: "1px solid #FF69B4",
            borderRadius: "6px",
            backgroundColor: simulation.status === "finished" ? "#666" : "#FF69B4",
            color: simulation.status === "finished" ? "#ffffff" : "#000000",
            cursor: simulation.status === "finished" ? "not-allowed" : "pointer",
            fontWeight: "600",
            boxShadow: "0 2px 4px rgba(255, 105, 180, 0.3)",
            transition: "all 0.2s ease",
          }}
        >
          {simulation.status === "idle" ? "▶ Start" : "⏭ Step"}
        </button>
        <button 
          type="button" 
          onClick={handleReset}
          style={{
            fontSize: "16px",
            padding: "12px 24px",
            border: "1px solid #FF69B4",
            borderRadius: "6px",
            backgroundColor: "#000000",
            color: "#FF69B4",
            cursor: "pointer",
            fontWeight: "600",
            boxShadow: "0 2px 4px rgba(255, 105, 180, 0.3)",
            transition: "all 0.2s ease",
          }}
        >
          ↻ Reset
        </button>
      </div>
    </div>
  );
}

