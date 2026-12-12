import { DLC_LABELS } from "../data/dlc";
import { wikiLink } from "../data/wiki";
import type { AnalysisResult } from "../types";
import { $, hudIcon, pct } from "./shared";

export function renderSummary(result: AnalysisResult): void {
  const phase = result.phaseProgress;
  const criteriaMet =
    phase?.criteria.filter((criterion) => criterion.met).length ?? 0;
  const progress = pct(result.unlockedCount, result.totalAchievements);
  $("summary").innerHTML = `
    <div class="campaign-summary">
      <span id="dlc-badge" class="dlc-badge dlc-${result.dlcLevel}">${DLC_LABELS[result.dlcLevel]}</span>
      <div class="campaign-progress">
        <strong>${result.unlockedCount}<span> / ${result.totalAchievements}</span></strong>
        <span>achievements</span>
        <span class="campaign-percent">${progress}%</span>
        <div class="progress-bar" role="progressbar" aria-label="Achievements unlocked" aria-valuenow="${result.unlockedCount}" aria-valuemin="0" aria-valuemax="${result.totalAchievements}"><div class="progress-fill" style="width:${progress}%"></div></div>
      </div>
      ${
        phase
          ? `<details class="campaign-phase">
        <summary><span>${phase.phaseName}</span><span class="campaign-phase-count">${criteriaMet}/${phase.criteria.length} phase checks</span></summary>
        <p>${phase.phaseDescription}</p>
        <ul class="phase-criteria">${phase.criteria.map((criterion) => `<li class="phase-criterion ${criterion.met ? "met" : "unmet"}">${criterion.wikiUrl ? wikiLink(criterion.wikiUrl, criterion.description) : criterion.description}${criterion.howTo ? `<span class="phase-how-to">${criterion.howTo}</span>` : ""}</li>`).join("")}</ul>
      </details>`
          : ""
      }
    </div>`;
}

export function renderOverview(result: AnalysisResult): void {
  const s = result.stats;
  const renderOverviewStat = (
    label: string,
    value: string,
    statKey: string,
  ): string => `
    <div class="overview-stat">
      <div class="overview-stat-label">${hudIcon(statKey)}<span>${label}</span></div>
      <div class="overview-stat-value">${value}</div>
    </div>
  `;

  const renderOverviewPanel = (
    title: string,
    description: string,
    items: string[],
  ): string => `
    <div class="overview-panel">
      <h3>${title}</h3>
      ${description ? `<p class="overview-panel-copy">${description}</p>` : ""}
      <div class="overview-stat-list">${items.join("")}</div>
    </div>
  `;

  $("overview").innerHTML = `
    <div class="overview-panels">
      ${renderOverviewPanel("Run History", "", [
        renderOverviewStat(
          "Mom Kills",
          s.momKills.toLocaleString(),
          "momKills",
        ),
        renderOverviewStat(
          "Mom's Heart Kills",
          s.momsHeartKills.toLocaleString(),
          "momKills",
        ),
        renderOverviewStat("Deaths", s.deaths.toLocaleString(), "deaths"),
        renderOverviewStat(
          "Win Streak",
          s.winStreak.toLocaleString(),
          "winStreak",
        ),
        renderOverviewStat(
          "Best Streak",
          s.bestStreak.toLocaleString(),
          "bestStreak",
        ),
      ])}
      ${renderOverviewPanel("Economy", "", [
        renderOverviewStat(
          "Eden Tokens",
          s.edenTokens.toLocaleString(),
          "edenTokens",
        ),
        renderOverviewStat(
          "Normal Donation",
          s.normalDonationCoins.toLocaleString(),
          "donationMachine",
        ),
        renderOverviewStat(
          "Greed Donation",
          s.greedDonationCoins.toLocaleString(),
          "greedDonation",
        ),
      ])}
      ${renderOverviewPanel("Environment", "", [
        renderOverviewStat(
          "Rocks Destroyed",
          s.rocksDestroyed.toLocaleString(),
          "rocksDestroyed",
        ),
        renderOverviewStat(
          "Tinted Rocks",
          s.tintedRocksDestroyed.toLocaleString(),
          "tintedRocks",
        ),
        renderOverviewStat(
          "Poop Destroyed",
          s.poopDestroyed.toLocaleString(),
          "poopDestroyed",
        ),
        renderOverviewStat(
          "Shopkeepers Killed",
          s.shopkeeperKills.toLocaleString(),
          "shopkeepers",
        ),
      ])}
    </div>
  `;
}

export function renderCompletionDashboard(result: AnalysisResult): void {
  const container = document.getElementById("completion-dashboard");
  if (!container) return;

  const baseMarks = result.completionGrid.reduce((a, c) => a + c.done, 0);
  const baseTotal = result.completionGrid.reduce((a, c) => a + c.total, 0);
  const taintedMarks = result.taintedCompletionGrid.reduce(
    (a, c) => a + c.done,
    0,
  );
  const taintedTotal = result.taintedCompletionGrid.reduce(
    (a, c) => a + c.total,
    0,
  );
  const completedChallenges = result.challenges.filter(
    (c) => c.completed,
  ).length;
  const unlockedBase = result.baseCharacters.filter((c) => c.unlocked).length;
  const unlockedTainted = result.taintedCharacters.filter(
    (c) => c.unlocked,
  ).length;

  const stat = (
    label: string,
    done: number,
    total: number,
    section: string,
  ) => {
    if (total === 0) return "";
    const percent = pct(done, total);
    return `
      <a class="stat-card" href="#${section}-section">
        <span class="stat-value">${done}/${total}</span>
        <span class="stat-label">${label} (${percent}%)</span>
        <span class="progress-bar"><span class="progress-fill" style="width:${percent}%"></span></span>
      </a>`;
  };

  container.innerHTML = `
    <div class="stat-grid">
      ${stat("Achievements", result.unlockedCount, result.totalAchievements, "missing-unlocks")}
      ${stat("Base Marks", baseMarks, baseTotal, "completion-grid")}
      ${stat("Tainted Marks", taintedMarks, taintedTotal, "tainted")}
      ${stat("Challenges", completedChallenges, result.challenges.length, "challenges")}
      ${stat("Characters", unlockedBase + unlockedTainted, result.baseCharacters.length + result.taintedCharacters.length, "characters")}
      ${stat("Bestiary", result.bestiaryEncountered, result.bestiaryTotal, "bestiary")}
    </div>`;
}
