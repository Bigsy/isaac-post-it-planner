import { getAchievement } from "../data/achievements";
import type { ItemQuality } from "../data/item-values";
import { charSpritePath } from "../data/sprites";
import {
  achievementWikiUrl,
  bossWikiUrl,
  challengeWikiUrl,
  characterWikiUrl,
  rewardWikiUrl,
  routeWikiUrl,
  wikiLink,
  wikiUrl,
} from "../data/wiki";
import type {
  ActionItem,
  AnalysisResult,
  RunGoal,
  SuppressedItem,
} from "../types";
import { $, actionAnchorId, escapeHtmlAttr, linkifyText } from "./shared";

function renderTimedBadge(timed: boolean, timedDescription?: string): string {
  if (!timed) return "";
  const description = timedDescription ?? "Timed route";
  const escaped = escapeHtmlAttr(description);
  return `<span class="run-timed" title="${escaped}" aria-label="${escaped}">timed</span>`;
}

const CATEGORY_LABELS: Record<ActionItem["category"], string> = {
  run: "Boss route",
  gate: "Progression goal",
  unlock: "Character unlock",
  mark: "Character mark",
  challenge: "Challenge",
  donation: "Donation grind",
  daily: "Daily challenge",
  warning: "Warning",
};

const CATEGORY_BADGE_CLASS: Record<ActionItem["category"], string> = {
  run: "high",
  gate: "high",
  unlock: "med",
  mark: "med",
  challenge: "med",
  donation: "low",
  daily: "high",
  warning: "opt",
};

function renderItemBadge(quality?: ItemQuality, name?: string): string {
  if (!quality) return "";
  const title = name ? ` title="${name}"` : "";
  return `<span class="item-badge ${quality}"${title}>${quality}</span>`;
}

function renderRunGoal(goal: RunGoal, isPrimary: boolean): string {
  const qualityBadge = renderItemBadge(goal.itemQuality, goal.itemName);
  const baseClass = `run-goal${isPrimary ? " primary" : ""}`;

  if (goal.type === "gate-progress") {
    return `<div class="${baseClass} gate">${goal.description}</div>`;
  }

  if (goal.type === "phase-criterion") {
    return `<div class="${baseClass} note">${goal.description}</div>`;
  }

  if (goal.isBundled) {
    const bossLink = wikiLink(bossWikiUrl(goal.boss), goal.boss);
    return `<div class="${baseClass} bundled">Works toward: ${bossLink} mark (partial progress unknown)</div>`;
  }

  const prefix = isPrimary ? "" : "Incidental reward: ";
  const bossLink = wikiLink(bossWikiUrl(goal.boss), goal.boss);
  const itemPart = goal.itemName
    ? ` → ${wikiLink(wikiUrl(goal.itemName), goal.itemName)}`
    : "";
  return `<div class="${baseClass}">${prefix}${bossLink} mark${itemPart} ${qualityBadge}</div>`;
}

function renderActionHeadline(item: ActionItem): string {
  if (item.primaryAchievementId || item.setupTarget) {
    const [title, ...instruction] = item.headline.split(" — ");
    if (!instruction.length) return escapeHtmlAttr(title);
    return `${escapeHtmlAttr(title)}<span class="rec-instruction">${escapeHtmlAttr(instruction.join(" — "))}</span>`;
  }
  if (item.category === "run" && item.character && item.route) {
    const routeHtml = item.routeWikiPath
      ? wikiLink(routeWikiUrl(item.routeWikiPath), item.route)
      : item.route;
    return `
      <div class="run-plan-header">
        <span class="run-character">${wikiLink(characterWikiUrl(item.character), item.character)}</span>
        <span class="run-arrow">→</span>
        <span class="run-destination">${routeHtml}</span>
      </div>
    `;
  }

  if (
    item.category === "mark" &&
    item.character &&
    item.headline.includes("->")
  ) {
    const [character, boss] = item.headline
      .split("->")
      .map((part) => part.trim());
    return `${wikiLink(characterWikiUrl(character), character)} -> ${wikiLink(bossWikiUrl(boss), boss)}`;
  }

  if (item.category === "unlock" && item.character) {
    return `Unlock ${wikiLink(characterWikiUrl(item.character), item.character)}`;
  }

  if (item.category === "challenge") {
    const match = item.headline.match(
      /^(Complete #\d+\s+)(.+?)(\s+—\s+unlocks\s+(.+))?$/,
    );
    if (match) {
      const [, prefix, challengeName, rewardPart, reward] = match;
      return `${prefix}${wikiLink(challengeWikiUrl(challengeName), challengeName)}${rewardPart ? ` — unlocks ${wikiLink(rewardWikiUrl(reward), reward)}` : ""}`;
    }
  }

  return linkifyText(item.headline, item.links);
}

function renderScoreBreakdown(item: ActionItem): string {
  if (!item.scoreBreakdown) return "";
  const b = item.scoreBreakdown;
  if (b.primaryBenefit != null)
    return `<details class="action-debug"><summary>Score breakdown</summary><div class="action-debug-grid">${[
      ["Primary unlock", b.primaryBenefit],
      ["Prerequisite progress", b.setupBenefit],
      ["Other useful rewards", b.additionalBenefit],
      ["Completion", b.completionBenefit],
      ["Burden penalty", -(b.burden ?? 0)],
      ["Final score", b.finalScore],
    ]
      .map(
        ([label, value]) =>
          `<span>${label}</span><strong>${Number(value).toFixed(1)}</strong>`,
      )
      .join("")}</div></details>`;
  return `
    <details class="action-debug">
      <summary>Score breakdown</summary>
      <div class="action-debug-grid">
        <span>impact</span><strong>${b.impact.toFixed(1)}</strong>
        <span>readiness</span><strong>${b.readiness.toFixed(1)}</strong>
        <span>effort</span><strong>${b.effort.toFixed(1)}</strong>
        <span>item quality</span><strong>${b.itemQuality.toFixed(1)}</strong>
        <span>phase</span><strong>${b.phaseAlignment.toFixed(1)}</strong>
        <span>community</span><strong>${b.communityMeta.toFixed(1)}</strong>
        <span>blocker decay</span><strong>${b.blockerDecay.toFixed(2)}</strong>
        <span>diversity</span><strong>${b.diversityPenalty.toFixed(1)}</strong>
        <span>base</span><strong>${b.baseScore.toFixed(1)}</strong>
        <span>final</span><strong>${b.finalScore.toFixed(1)}</strong>
      </div>
    </details>
  `;
}

function renderActionCard(item: ActionItem, expanded: boolean): string {
  const label = item.selectionLabel || CATEGORY_LABELS[item.category];
  const badge = `<span class="badge ${CATEGORY_BADGE_CLASS[item.category]}">${escapeHtmlAttr(label)}</span>`;
  const portrait = item.character && charSpritePath(item.character);
  const itemBadge = renderItemBadge(item.itemQuality, item.itemName);
  const blockedHtml =
    item.blockedBy && item.blockedBy.length > 0
      ? `<div class="blocked-by">Needs: ${item.blockedBy
          .map((blocker) => {
            if (blocker.achievementId != null) {
              const achievement = getAchievement(blocker.achievementId);
              const url = achievementWikiUrl(achievement.name);
              return url
                ? `${blocker.description} ${wikiLink(url, "↗")}`
                : blocker.description;
            }
            return blocker.description;
          })
          .join("; ")}</div>`
      : "";
  const whyFirst =
    !item.selectionLabel && item.whyFirst
      ? `<div class="action-why-first">${item.whyFirst}</div>`
      : "";
  const goals =
    item.category === "run" && item.goals && item.goals.length > 0
      ? `<div class="run-goals">${item.goals.map((goal, index) => renderRunGoal(goal, index === 0)).join("")}</div>`
      : "";
  const detail = `<div class="rec-reason">${item.detail}</div>`;
  const debug = renderScoreBreakdown(item);
  const compact =
    !expanded && (item.detail.length > 150 || (item.goals?.length ?? 0) > 2);
  const body = compact
    ? `
      <details class="card-details">
        <summary class="card-details-summary">More detail</summary>
        <div class="card-details-body">${detail}${whyFirst}${goals}${blockedHtml}${debug}</div>
      </details>
    `
    : `${detail}${whyFirst}${goals}${blockedHtml}${debug}`;

  return `
    <article id="${actionAnchorId(item)}" class="rec-card action-card tier-${item.tier}${item.isToxicWarning ? " toxic-warning" : ""}">
      <div class="rec-meta">${badge}${renderTimedBadge(!!item.timed, item.timedDescription)}${itemBadge}</div>
      <div class="rec-header">
        ${portrait ? `<img src="${portrait}" alt="" class="run-portrait">` : ""}
        <div>${renderActionHeadline(item)}</div>
      </div>
      ${compact ? `<div class="rec-reason rec-reason-preview">${item.detail}</div>` : ""}
      ${body}
    </article>
  `;
}

function renderSuppressedItems(
  suppressedItems: SuppressedItem[] | undefined,
): string {
  if (!suppressedItems || suppressedItems.length === 0) return "";
  return `
    <details class="lane-section">
      <summary>Suppressed (${suppressedItems.length})</summary>
      <div class="guardrails-panel">
        ${suppressedItems
          .map(
            (entry) => `
          <div class="guardrail-item">
            <strong>${entry.item.headline}</strong>
            <p>${entry.reason}</p>
            <p>Suppressed by <code>${entry.suppressedBy}</code> at ${entry.originalScore.toFixed(1)}</p>
          </div>
        `,
          )
          .join("")}
      </div>
    </details>
  `;
}

function renderEmptyPlan(result: AnalysisResult): string {
  if (
    result.totalAchievements > 0 &&
    result.unlockedCount === result.totalAchievements
  ) {
    return `<p class="all-unlocked"><img src="img/hud/heart.png" alt=""> All ${result.totalAchievements} achievements unlocked!</p>`;
  }
  if (result.ongoingGoals.length > 0) {
    return `<p class="empty">No single run fits these preferences. <a href="#ongoing-goals">View ongoing goals (${result.ongoingGoals.length})</a></p>`;
  }
  return '<p class="empty">No suitable next run matches these preferences. Reset preferences or check <a href="#missing-unlocks-section">Missing Unlocks</a>.</p>';
}

export function renderActionPlan(result: AnalysisResult): void {
  const { actionItems, suppressedItems, ongoingGoals } = result;
  const warningsEl = document.getElementById("warnings");
  const tierOneEl = document.getElementById("tier-1");
  const tierTwoThreeEl = document.getElementById("tier-2-3");
  if (!warningsEl || !tierOneEl || !tierTwoThreeEl) return;

  $("later-goals").innerHTML = "";
  const warnings = actionItems.filter((item) => item.isToxicWarning);
  const guardrails = actionItems.filter(
    (item) => item.category === "warning" && !item.isToxicWarning,
  );
  const actionable = actionItems.filter(
    (item) => item.category !== "warning" && !item.excluded,
  );
  const tierOne = actionable.filter((item) => item.tier === 1);
  const tierTwo = actionable.filter((item) => item.tier === 2);
  const tierThree = actionable.filter((item) => item.tier === 3);
  const backlog = actionable.filter((item) => item.tier === "backlog");

  warningsEl.innerHTML =
    warnings.length > 0
      ? `<section class="warning-lane"><div class="warning-lane-header">Toxic Item Warnings</div><div class="warning-lane-cards">${warnings.map((item) => renderActionCard(item, true)).join("")}</div></section>`
      : "";

  if (actionable.length === 0 && ongoingGoals.length === 0) {
    tierOneEl.innerHTML = renderEmptyPlan(result);
    tierTwoThreeEl.innerHTML =
      guardrails.length > 0
        ? `<details class="lane-section"><summary>Things to Know (${guardrails.length})</summary><div class="guardrails-panel">${guardrails.map((item) => `<div class="guardrail-item"><strong>${item.headline}</strong><p>${item.detail}</p></div>`).join("")}</div></details>`
        : "";
    return;
  }

  tierOneEl.innerHTML = tierOne.length
    ? `<div class="path-group tier-1"><h3 class="sr-only">Next run</h3><div class="path-group-cards">${tierOne.map((item, index) => renderActionCard(item, index === 0)).join("")}</div></div>`
    : renderEmptyPlan(result);

  const sections: string[] = [];
  if (tierTwo.length > 0) {
    sections.push(
      `<div class="path-group path-group-secondary path-group-grid tier-2"><h3 class="path-group-header">Good Alternatives</h3><div class="path-group-cards">${tierTwo.map((item) => renderActionCard(item, false)).join("")}</div></div>`,
    );
  } else if (tierOne.length > 0 && actionable.length < 3) {
    sections.push(
      `<div class="path-group path-group-secondary"><h3 class="path-group-header">Good Alternatives</h3><p class="section-intro">Focus on the top pick for now — no equally strong alternatives yet.</p></div>`,
    );
  }

  const laterSections: string[] = [];
  if (tierThree.length > 0) {
    const TIER3_CAP = 10;
    const visibleThree = tierThree.slice(0, TIER3_CAP);
    const hiddenThree = tierThree.slice(TIER3_CAP);
    const showAllBtn =
      hiddenThree.length > 0
        ? `<div class="tier3-show-all-wrap"><button class="tier3-show-all" type="button">Show all (${tierThree.length})</button></div>`
        : "";
    const hiddenHtml =
      hiddenThree.length > 0
        ? `<div class="tier3-overflow hidden">${hiddenThree.map((item) => renderActionCard(item, false)).join("")}</div>`
        : "";
    laterSections.push(
      `<details class="lane-section"><summary>Other runs (${tierThree.length})</summary><div class="path-group-cards">${visibleThree.map((item) => renderActionCard(item, false)).join("")}</div>${hiddenHtml}${showAllBtn}</details>`,
    );
  }

  if (backlog.length > 0)
    laterSections.push(
      `<details class="lane-section"><summary>Lower priority (${backlog.length})</summary><div class="path-group-cards">${backlog.map((item) => renderActionCard(item, false)).join("")}</div></details>`,
    );

  if (ongoingGoals.length > 0) {
    laterSections.push(
      `<details class="lane-section" id="ongoing-goals"><summary>Ongoing goals (${ongoingGoals.length})</summary>${ongoingGoals.map((item) => renderActionCard(item, false)).join("")}</details>`,
    );
  }
  $("later-goals").innerHTML = laterSections.join("");

  if (guardrails.length > 0) {
    sections.push(
      `<details class="lane-section"><summary>Things to Know (${guardrails.length})</summary><div class="guardrails-panel">${guardrails.map((item) => `<div class="guardrail-item"><strong>${item.headline}</strong><p>${item.detail}</p></div>`).join("")}</div></details>`,
    );
  }

  sections.push(renderSuppressedItems(suppressedItems));
  tierTwoThreeEl.innerHTML = sections.join("");

  // Wire up "Show all" for capped tier 3
  const showAllBtn = $("later-goals").querySelector(".tier3-show-all");
  if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
      const overflow = $("later-goals").querySelector(".tier3-overflow");
      if (overflow) overflow.classList.remove("hidden");
      showAllBtn.parentElement?.remove();
    });
  }
}

export function renderPowerTargets(result: AnalysisResult): void {
  const container = $("missing-power");
  container.onclick = (event) => {
    const toggle = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "#power-targets-toggle",
    );
    if (toggle) {
      const expanded = toggle.getAttribute("aria-expanded") !== "true";
      container
        .querySelectorAll<HTMLElement>(".power-target")
        .forEach((card, index) => {
          card.hidden = !expanded && index >= 6;
        });
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded
        ? "Show fewer"
        : `Show all ${result.missingPower.length}`;
      return;
    }
  };
  container.innerHTML = `<h3>Powerful unlocks to work toward</h3><p>Useful rewards beyond your next run, with the steps needed to reach them.</p>
    <div id="power-target-list" class="power-targets">${result.missingPower.map((t, index) => `<article class="power-target"${index >= 6 ? " hidden" : ""}><h3>${wikiLink(t.sourceUrls[1], escapeHtmlAttr(t.name))}</h3><span class="power-status">${t.status}</span><p>${escapeHtmlAttr(t.benefit)}</p><p><strong>Unlock method:</strong> ${escapeHtmlAttr(t.method)}</p>${t.requirements.length ? `<p><strong>Requirements:</strong> ${t.requirements.map(escapeHtmlAttr).join("; ")}</p>` : ""}<p><strong>Next step:</strong> ${t.actionId && result.actionItems.some((a) => a.id === t.actionId && !a.excluded) ? `<a href="#action-${t.actionId}">${escapeHtmlAttr(t.nextStep)}</a>` : escapeHtmlAttr(t.nextStep)}</p></article>`).join("")}</div>
    ${result.missingPower.length > 6 ? `<button type="button" id="power-targets-toggle" aria-expanded="false" aria-controls="power-target-list">Show all ${result.missingPower.length}</button>` : ""}
    ${result.missingPower.length ? "" : "<p>No reviewed power unlocks remain for this save.</p>"}
`;
}
