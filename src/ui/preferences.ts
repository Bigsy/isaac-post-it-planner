import { DEFAULT_PREFERENCES } from "../planner-scoring";
import type { AnalysisResult, PlannerPreferences } from "../types";
import { $, escapeHtmlAttr } from "./shared";

export function renderPreferences(
  result: AnalysisResult,
  onChange: (preferences: PlannerPreferences) => void,
): void {
  const controls = $("planner-preferences");
  const preferences = result.preferences;
  const characters = [
    ...result.completionGrid,
    ...result.taintedCompletionGrid,
  ].map((c) => c.name);
  const wasOpen = controls.querySelector("details")?.open ?? false;

  controls.innerHTML = `
    <div class="planner-controls">
      <label>Goal <select id="planner-objective">
        <option value="power" ${preferences.objective === "power" ? "selected" : ""}>Power unlocks</option>
        <option value="completion" ${preferences.objective === "completion" ? "selected" : ""}>Completion</option>
      </select></label>
      <label><input type="checkbox" id="planner-no-timed" ${preferences.noTimedRuns ? "checked" : ""}> Avoid timed runs</label>
      <button type="button" id="planner-reset">Reset</button>
    </div>
    <details${wasOpen ? " open" : ""}>
      <summary>Avoid characters (${preferences.avoidedCharacters.length})</summary>
      <div class="character-preferences">${characters
        .map(
          (character, index) => `
        <label><input id="avoid-character-${index}" type="checkbox" data-avoid-character="${escapeHtmlAttr(character)}" ${preferences.avoidedCharacters.includes(character) ? "checked" : ""}> ${escapeHtmlAttr(character)}</label>
      `,
        )
        .join("")}</div>
    </details>`;

  controls.onchange = (event) => {
    const target = event.target;
    if (
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement
      )
    )
      return;
    const next = {
      ...preferences,
      avoidedCharacters: [...preferences.avoidedCharacters],
    };
    if (target.id === "planner-objective") {
      next.objective = target.value === "completion" ? "completion" : "power";
    } else if (target instanceof HTMLInputElement) {
      if (target.id === "planner-no-timed") next.noTimedRuns = target.checked;
      const character = target.dataset.avoidCharacter;
      if (character)
        next.avoidedCharacters = target.checked
          ? [...next.avoidedCharacters, character]
          : next.avoidedCharacters.filter((name) => name !== character);
    }
    onChange(next);
    document.getElementById(target.id)?.focus({ preventScroll: true });
  };
  $("planner-reset").onclick = () => {
    onChange({ ...DEFAULT_PREFERENCES, avoidedCharacters: [] });
    $("planner-reset").focus({ preventScroll: true });
  };
}
