import { getChallengePriority } from "../data/challenge-tiers";
import { BOSS_SHORT_NAME } from "../data/characters";
import { bossIconPath, charSpritePath, markSpritePath } from "../data/sprites";
import { TAINTED_BOSS_SHORT_NAMES } from "../data/tainted-marks";
import {
  bossWikiUrl,
  challengeWikiUrl,
  characterWikiUrl,
  rewardWikiUrl,
  wikiLink,
} from "../data/wiki";
import type {
  ActionItem,
  AnalysisResult,
  ChallengeInfo,
  CharacterProgress,
  TaintedCharacterProgress,
} from "../types";
import { $ } from "./shared";

function markCell(mark: {
  done: boolean;
  achievementId: number | null;
  boss: string;
}): string {
  if (mark.achievementId === null) {
    return `<td class="mark na">-</td>`;
  }
  const src = markSpritePath(mark.boss, mark.done);
  const state = mark.done ? "done" : "missing";
  if (src) {
    return `<td class="mark ${state}" title="Achievement #${mark.achievementId}"><img src="${src}" alt="${state}" class="mark-icon"></td>`;
  }
  return mark.done
    ? `<td class="mark done" title="Achievement #${mark.achievementId}">&#10003;</td>`
    : `<td class="mark missing" title="Achievement #${mark.achievementId}">&#10007;</td>`;
}

interface GridConfig {
  elementId: string;
  nearCompleteThreshold: number;
  bossFullNames: string[];
  recommendedChars?: Set<string>;
}

function bossHeaderCell(shortName: string, fullName: string): string {
  const iconSrc = bossIconPath(fullName);
  const link = bossWikiUrl(shortName);
  const iconHtml = iconSrc
    ? `<img src="${iconSrc}" alt="${shortName}" class="boss-icon" title="${shortName}">`
    : "";
  const label = wikiLink(link, shortName);
  return `<th>${iconHtml}<span class="boss-label">${label}</span></th>`;
}

function renderGrid(
  grid: (CharacterProgress | TaintedCharacterProgress)[],
  bossHeaders: string[],
  config: GridConfig,
): void {
  const container = document.getElementById(config.elementId);
  if (!container) return;

  if (grid.length === 0) {
    container.innerHTML = `<p class="empty">No completion marks available for this DLC version.</p>`;
    return;
  }

  const headerRow = `<tr><th>Character</th>${bossHeaders
    .map((b, i) => bossHeaderCell(b, config.bossFullNames[i] ?? b))
    .join("")}</tr>`;

  const rows = grid.map((char) => {
    const remaining = char.total - char.done;
    const nearComplete =
      remaining > 0 &&
      remaining <= config.nearCompleteThreshold &&
      char.done > 0;
    const completionPct = char.total === 0 ? 0 : (char.done / char.total) * 100;
    const isComplete = char.done === char.total && char.total > 0;
    const isRecommended = config.recommendedChars?.has(char.name) ?? false;
    const rowClass = nearComplete
      ? "near-complete"
      : isComplete
        ? "complete"
        : "";
    const filterStatus = isRecommended
      ? "recommended"
      : isComplete
        ? "complete"
        : nearComplete
          ? "near-complete"
          : "incomplete";
    const cells = char.marks.map(markCell).join("");
    const portrait = charSpritePath(char.name);
    const portraitHtml = portrait
      ? `<img src="${portrait}" alt="" class="char-portrait">`
      : "";
    const charLink = wikiLink(characterWikiUrl(char.name), char.name);
    const doneCount = `<span class="char-done-count">${char.done}/${char.total}</span>`;
    const gradientStyle = `background: linear-gradient(90deg, rgba(76,175,80,${((completionPct * 0.06) / 100).toFixed(3)}) 0%, rgba(76,175,80,${((completionPct * 0.06) / 100).toFixed(3)}) ${completionPct.toFixed(0)}%, transparent ${completionPct.toFixed(0)}%)`;
    return `<tr class="${rowClass}" data-status="${filterStatus}" style="${gradientStyle}"><td class="char-name">${portraitHtml}${charLink} ${doneCount}</td>${cells}</tr>`;
  });

  // Mobile card view
  const cards = grid
    .map((char) => {
      const portrait = charSpritePath(char.name);
      const portraitHtml = portrait
        ? `<img src="${portrait}" alt="" class="char-portrait">`
        : "";
      const charLink = wikiLink(characterWikiUrl(char.name), char.name);
      const completionPct =
        char.total === 0 ? 0 : (char.done / char.total) * 100;
      const remaining = char.total - char.done;
      const nearComplete =
        remaining > 0 &&
        remaining <= config.nearCompleteThreshold &&
        char.done > 0;
      const isComplete = char.done === char.total && char.total > 0;
      const isRecommended = config.recommendedChars?.has(char.name) ?? false;
      const filterStatus = isRecommended
        ? "recommended"
        : isComplete
          ? "complete"
          : nearComplete
            ? "near-complete"
            : "incomplete";
      const missing = char.marks.filter(
        (m) => m.achievementId !== null && !m.done,
      );
      const missingHtml =
        missing.length > 0
          ? `<div class="mobile-card-missing">${missing
              .map((m) => {
                const src = markSpritePath(m.boss, false);
                const shortName =
                  bossHeaders[
                    char.marks.findIndex((mark) => mark.boss === m.boss)
                  ] ?? m.boss;
                return src
                  ? `<span class="mobile-mark" title="${shortName}"><img src="${src}" alt="${shortName}" class="mark-icon"></span>`
                  : `<span class="mobile-mark" title="${shortName}">${shortName}</span>`;
              })
              .join("")}</div>`
          : `<div class="mobile-card-complete">All marks complete</div>`;
      return `<div class="mobile-char-card" data-status="${filterStatus}"><div class="mobile-card-header">${portraitHtml}${charLink} <span class="char-done-count">${char.done}/${char.total}</span></div><div class="progress-bar"><div class="progress-fill" style="width:${completionPct.toFixed(1)}%"></div></div>${missingHtml}</div>`;
    })
    .join("");

  container.innerHTML = `
    <div class="marks-table-wrapper desktop-only">
      <table class="marks-table">
        <thead>${headerRow}</thead>
        <tbody>${rows.join("")}</tbody>
      </table>
    </div>
    <div class="mobile-char-cards mobile-only">${cards}</div>
  `;
}

export function renderCompletionGrid(
  grid: CharacterProgress[],
  recommendedChars?: Set<string>,
): void {
  const bossHeaders =
    grid.length > 0
      ? grid[0].marks.map((m) => BOSS_SHORT_NAME[m.boss] ?? m.boss)
      : [];
  const bossFullNames = grid.length > 0 ? grid[0].marks.map((m) => m.boss) : [];
  renderGrid(grid, bossHeaders, {
    elementId: "completion-grid",
    nearCompleteThreshold: 4,
    bossFullNames,
    recommendedChars,
  });
}

export function renderTaintedCompletionGrid(
  grid: TaintedCharacterProgress[],
  recommendedChars?: Set<string>,
): void {
  const bossFullNames = grid.length > 0 ? grid[0].marks.map((m) => m.boss) : [];
  renderGrid(grid, [...TAINTED_BOSS_SHORT_NAMES], {
    elementId: "tainted-completion-grid",
    nearCompleteThreshold: 3,
    bossFullNames,
    recommendedChars,
  });
}

export function renderChallenges(
  challenges: ChallengeInfo[],
  actionItems: ActionItem[],
): void {
  // Action tiers show what fits the player's current route; the curated challenge
  // order supplies the broader reward-first advice within this section.
  const recommendedIds = new Set<number>();
  for (const item of actionItems) {
    if (
      item.category === "challenge" &&
      item.challengeId != null &&
      (item.tier === 1 || item.tier === 2)
    ) {
      recommendedIds.add(item.challengeId);
    }
  }

  const recommended = challenges
    .filter((c) => !c.completed && getChallengePriority(c.id) != null)
    .sort(
      (a, b) =>
        getChallengePriority(a.id)!.rank - getChallengePriority(b.id)!.rank,
    );
  const remainingIncomplete = challenges.filter(
    (c) => !c.completed && getChallengePriority(c.id) == null,
  );
  const completed = challenges.filter((c) => c.completed);

  const renderRow = (c: ChallengeInfo) => {
    const priority = getChallengePriority(c.id);
    const rewardHtml = c.reward
      ? `<span class="reward">Unlocks: ${wikiLink(rewardWikiUrl(c.reward), c.reward)}</span>`
      : "";
    const nameLink = wikiLink(challengeWikiUrl(c.name), c.name);
    const status = c.completed
      ? "completed"
      : priority
        ? "recommended"
        : "incomplete";
    const cls = c.completed ? "challenge-row done" : "challenge-row";
    const active = recommendedIds.has(c.id)
      ? `<span class="challenge-now-badge">Good next pick</span>`
      : "";
    const badge = priority
      ? `<span class="challenge-rec-badge ${priority.tier}">#${priority.rank} ${priority.tier === "high" ? "Top priority" : "Worthwhile"}</span>`
      : "";
    const reason = priority
      ? `<span class="challenge-reason">${priority.reason}</span>`
      : "";
    return `<div class="${cls}" data-status="${status}"><div class="challenge-main"><span class="ch-id">#${c.id}</span> ${nameLink} ${rewardHtml}${active}${badge}</div>${reason}</div>`;
  };

  let html = "";
  if (recommended.length > 0) {
    html += `<h3 data-group="recommended">Best rewards first (${recommended.length})</h3><p class="challenge-order-note" data-group="recommended">A rough community-consensus order. Top priority is the strongest payoff; worthwhile picks are useful once those are done.</p><div class="challenge-rows" data-group="recommended">${recommended.map(renderRow).join("")}</div>`;
  }
  html += `<h3 data-group="incomplete">Completion cleanup (${remainingIncomplete.length})</h3><div class="challenge-rows" data-group="incomplete">${remainingIncomplete.map(renderRow).join("")}</div>`;
  if (completed.length > 0) {
    html += `<details class="challenge-completed-toggle" data-group="completed"><summary>Completed (${completed.length})</summary><div class="challenge-rows">${completed.map(renderRow).join("")}</div></details>`;
  }
  $("challenges").innerHTML = html;
}

export function renderCharacterUnlocks(result: AnalysisResult): void {
  const COLLAPSE_THRESHOLD = 10;

  const renderCharItem = (c: (typeof result.baseCharacters)[0]) => {
    const cls = c.unlocked ? "char-unlock unlocked" : "char-unlock locked";
    const status = c.unlocked ? "unlocked" : "locked";
    const portrait = charSpritePath(c.name);
    const portraitHtml = portrait
      ? `<img src="${portrait}" alt="" class="char-unlock-portrait">`
      : "";
    const nameLink = wikiLink(characterWikiUrl(c.name), c.name);
    const desc = c.unlocked
      ? ""
      : `<div class="unlock-how">${c.unlockDescription}</div>`;
    return `<div class="${cls}" data-status="${status}">${portraitHtml} ${nameLink}${desc}</div>`;
  };

  const renderGroup = (chars: typeof result.baseCharacters, title: string) => {
    const locked = chars.filter((c) => !c.unlocked);
    const unlocked = chars.filter((c) => c.unlocked);

    let html = `<h3>${title}</h3>`;
    if (locked.length > 0) {
      html += `<h4 class="char-group-label">Locked (${locked.length})</h4><div class="char-list">${locked.map(renderCharItem).join("")}</div>`;
    }
    if (unlocked.length > COLLAPSE_THRESHOLD) {
      html += `<details class="char-unlocked-toggle"><summary>Unlocked (${unlocked.length})</summary><div class="char-list">${unlocked.map(renderCharItem).join("")}</div></details>`;
    } else if (unlocked.length > 0) {
      html += `<h4 class="char-group-label">Unlocked (${unlocked.length})</h4><div class="char-list">${unlocked.map(renderCharItem).join("")}</div>`;
    }
    return html;
  };

  let html = renderGroup(result.baseCharacters, "Base Characters");
  if (result.taintedCharacters.length > 0) {
    html += renderGroup(result.taintedCharacters, "Tainted Characters");
  }
  $("characters").innerHTML = html;
}
