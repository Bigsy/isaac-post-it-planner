import type { AnalysisResult } from "./types";
import {
  renderChallenges,
  renderCharacterUnlocks,
  renderCompletionGrid,
  renderTaintedCompletionGrid,
} from "./ui/completion";
import { renderFilters } from "./ui/filters";
import { renderActionPlan, renderPowerTargets } from "./ui/planning";
import { $ } from "./ui/shared";
import {
  renderCompletionDashboard,
  renderOverview,
  renderSummary,
} from "./ui/summary";
import {
  renderBestiary,
  renderBossKillMilestones,
  renderGreedMachine,
  renderMissingUnlocks,
} from "./ui/tracking";

export function renderResults(result: AnalysisResult): void {
  document.body.classList.add("has-results");
  $("upload-section").classList.add("collapsed");
  $("results").classList.remove("hidden");

  renderSummary(result);
  renderOverview(result);
  renderGreedMachine(result);
  renderActionPlan(result);
  renderPowerTargets(result);
  renderBossKillMilestones(result.bossKillMilestones);
  renderCompletionDashboard(result);

  // Build recommended character set from tier 1/2 action items
  const recommendedChars = new Set<string>();
  for (const item of result.actionItems) {
    if (item.character && (item.tier === 1 || item.tier === 2)) {
      recommendedChars.add(item.character);
    }
  }

  renderCompletionGrid(result.completionGrid, recommendedChars);

  // Conditional grid heading: drop "(Base)" when no tainted section
  const gridHeading = document.querySelector("#completion-grid-section h2");
  if (gridHeading) {
    gridHeading.textContent =
      result.dlcLevel === "repentance"
        ? "Completion Marks (Base)"
        : "Completion Marks";
  }

  // Conditionally show/hide tainted section
  const taintedSection = document.getElementById("tainted-section");
  if (taintedSection) {
    if (result.dlcLevel === "repentance") {
      taintedSection.classList.remove("hidden");
      renderTaintedCompletionGrid(
        result.taintedCompletionGrid,
        recommendedChars,
      );
    } else {
      taintedSection.classList.add("hidden");
    }
  }

  renderChallenges(result.challenges, result.actionItems);

  renderCharacterUnlocks(result);

  renderBestiary(result);
  renderMissingUnlocks(result.missingUnlocks);

  renderFilters(result.dlcLevel === "repentance");
}

export function showError(message: string): void {
  const error = $("error");
  if ($("results").classList.contains("hidden")) {
    $("drop-zone").after(error);
  } else {
    $("results").before(error);
  }
  error.textContent = message;
  error.classList.remove("hidden");
  error.focus();
}

export function clearError(): void {
  $("error").textContent = "";
  $("error").classList.add("hidden");
}
