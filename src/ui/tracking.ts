import { getAchievement } from "../data/achievements";
import { charSpritePath } from "../data/sprites";
import {
  achievementWikiUrl,
  bestiaryWikiUrl,
  bossWikiUrl,
  characterWikiUrl,
  wikiLink,
} from "../data/wiki";
import type {
  AnalysisResult,
  BestiaryEntry,
  BossKillMilestoneGroupStatus,
  GreedMachineCharacterStat,
  GreedMachineMilestoneStatus,
  MissingUnlocksResult,
} from "../types";
import { pct } from "./shared";

function renderGreedMachineGroup(
  stats: GreedMachineCharacterStat[],
  label: string,
): string {
  if (stats.length === 0) return "";

  const rows = stats
    .map((stat) => {
      const portrait = charSpritePath(stat.character);
      const portraitHtml = portrait
        ? `<img src="${portrait}" alt="" class="greed-character-portrait">`
        : "";
      const nameHtml = wikiLink(
        characterWikiUrl(stat.character),
        stat.character,
      );
      const severity =
        stat.greedJamChance === 0
          ? "safe"
          : stat.greedJamChance <= 5
            ? "low"
            : stat.greedJamChance <= 10
              ? "medium"
              : "high";
      return `
      <tr>
        <td><span class="greed-character">${portraitHtml}${nameHtml}</span></td>
        <td>${stat.coinsDonated.toLocaleString()}</td>
        <td><span class="jam-badge jam-${severity}">${stat.greedJamChance}%</span></td>
        <td><span class="jam-badge jam-${stat.greedierJamChance === 0 ? "safe" : "low"}">${stat.greedierJamChance}%</span></td>
      </tr>`;
    })
    .join("");

  return `
    <details class="greed-machine-group" open>
      <summary>${label} (${stats.length})</summary>
      <div class="greed-table-scroll">
        <table class="greed-machine-table">
          <thead><tr><th>Character</th><th>Coins</th><th>Greed</th><th>Greedier</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </details>`;
}

function renderDonationMilestones(
  milestones: GreedMachineMilestoneStatus[],
  currentCoins: number,
  heading: string,
): string {
  if (milestones.length === 0) return "";

  const nextMilestone = milestones.find((milestone) => !milestone.unlocked);
  const nextHtml = nextMilestone
    ? `<span class="greed-milestones-next">Next: <strong>${currentCoins.toLocaleString()} / ${nextMilestone.coins.toLocaleString()}</strong> — ${wikiLink(achievementWikiUrl(getAchievement(nextMilestone.achievementId).name), nextMilestone.reward)}</span>`
    : `<span class="greed-milestones-next greed-milestones-complete">All donation rewards unlocked</span>`;

  const cards = milestones
    .map((milestone) => {
      const isNext = milestone === nextMilestone;
      const stateClass = milestone.unlocked
        ? "unlocked"
        : isNext
          ? "next"
          : "locked";
      const stateLabel = milestone.unlocked
        ? currentCoins >= milestone.coins
          ? "Reward earned"
          : "Previously reached"
        : isNext
          ? "Next reward"
          : "Locked";
      const rewardLink = wikiLink(
        achievementWikiUrl(getAchievement(milestone.achievementId).name),
        milestone.reward,
      );
      return `
      <li class="greed-milestone greed-milestone-${stateClass}${milestone.strategic ? " greed-milestone-strategic" : ""}">
        <span class="greed-milestone-coins">${milestone.coins.toLocaleString()} coins</span>
        <span class="greed-milestone-reward">${rewardLink}</span>
        <span class="greed-milestone-state">${stateLabel}</span>
      </li>`;
    })
    .join("");

  return `
    <div class="greed-milestones">
      <div class="greed-milestones-heading">
        <h4>${heading}</h4>
        ${nextHtml}
      </div>
      <ol class="greed-milestone-grid">${cards}</ol>
    </div>`;
}

function renderNormalDonationMachine(result: AnalysisResult): string {
  if (result.normalDonationMilestones.length === 0) return "";

  const total = result.stats.normalDonationCoins;
  const machineProgress = Math.min(100, Math.max(0, total / 9.99));
  return `
    <div class="donation-machine-panel normal-donation-panel">
      <div class="donation-machine-panel-heading">
        <div>
          <h3>Normal Donation Machine</h3>
          <p>Shop upgrades and item unlocks earned by donating during regular runs.</p>
        </div>
      </div>
      <div class="greed-machine-summary">
        <div>
          <span class="greed-machine-total">${total.toLocaleString()} / 999</span>
          <span class="greed-machine-total-label">current machine balance</span>
          <span class="donation-balance-note">Earned rewards remain unlocked if the balance later falls.</span>
        </div>
      </div>
      <div class="greed-machine-progress" role="progressbar" aria-label="Normal Donation Machine progress" aria-valuemin="0" aria-valuemax="999" aria-valuenow="${Math.min(999, Math.max(0, total))}">
        <div class="greed-machine-progress-fill" style="width:${machineProgress}%"></div>
      </div>
      ${renderDonationMilestones(result.normalDonationMilestones, total, "Shop & Item Rewards")}
      <div class="donation-limit-warning">
        <strong>Stop at 999.</strong> Donating a 1,000th coin makes the machine explode and resets its balance to 0 with no additional unlock.
      </div>
    </div>`;
}

export function renderGreedMachine(result: AnalysisResult): void {
  const section = document.getElementById("greed-machine-section");
  const container = document.getElementById("greed-machine");
  if (!section || !container) return;

  if (
    result.normalDonationMilestones.length === 0 &&
    result.greedMachineStats.length === 0
  ) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  const normalMachineHtml = renderNormalDonationMachine(result);
  if (result.greedMachineStats.length === 0) {
    container.innerHTML = normalMachineHtml;
    return;
  }

  const baseStats = result.greedMachineStats.filter((stat) => !stat.isTainted);
  const taintedStats = result.greedMachineStats.filter(
    (stat) => stat.isTainted,
  );
  const total = result.stats.greedDonationCoins;
  const machineProgress = Math.min(100, Math.max(0, total / 10));
  const unlockedCharacters = new Set<string>(["Isaac"]);
  for (const character of result.baseCharacters) {
    if (!character.unlocked) continue;
    unlockedCharacters.add(
      character.name === "The Forgotten"
        ? "Forgotten"
        : character.name === "Jacob & Esau"
          ? "Jacob"
          : character.name,
    );
  }
  for (const character of result.taintedCharacters) {
    if (character.unlocked) unlockedCharacters.add(character.name);
  }
  const safest = result.greedMachineStats
    .filter(
      (stat) =>
        stat.greedJamChance === 0 && unlockedCharacters.has(stat.character),
    )
    .sort((a, b) => a.coinsDonated - b.coinsDonated)[0];
  const safestHtml = safest
    ? `<span>Safest next donor: ${wikiLink(characterWikiUrl(safest.character), safest.character)} (${safest.coinsDonated} coins)</span>`
    : "";

  container.innerHTML = `
    ${normalMachineHtml}
    <div class="donation-machine-panel greed-donation-panel">
      <div class="donation-machine-panel-heading">
        <div>
          <h3>Greed Donation Machine</h3>
          <p>Lifetime donations and per-character jam chances. Greedier mode caps the calculated chance at 1%.</p>
        </div>
      </div>
      <div class="greed-machine-summary">
        <div>
          <span class="greed-machine-total">${total.toLocaleString()} / 1,000</span>
          <span class="greed-machine-total-label">total machine donations</span>
        </div>
        ${safestHtml}
      </div>
      <div class="greed-machine-progress" role="progressbar" aria-label="Greed Donation Machine progress" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="${Math.min(1000, Math.max(0, total))}">
        <div class="greed-machine-progress-fill" style="width:${machineProgress}%"></div>
      </div>
      ${renderDonationMilestones(result.greedMachineMilestones, total, "Greed Mode Rewards")}
      <div class="greed-machine-groups">
        ${renderGreedMachineGroup(baseStats, "Base Characters")}
        ${renderGreedMachineGroup(taintedStats, "Tainted Characters")}
      </div>
    </div>`;
}

function renderBestiaryGroup(
  entries: BestiaryEntry[],
  label: string,
  open: boolean,
): string {
  if (entries.length === 0) return "";
  const encountered = entries.filter((e) => e.encountered > 0).length;

  const rows = entries
    .map((e) => {
      const cls = e.encountered === 0 ? ' class="not-encountered"' : "";
      const nameHtml = wikiLink(bestiaryWikiUrl(e.name), e.name);
      return `<tr${cls}><td>${nameHtml}</td><td>${e.encountered}</td><td>${e.kills}</td><td>${e.hitsTaken}</td><td>${e.deathsTo}</td></tr>`;
    })
    .join("");

  return `
    <details class="bestiary-group"${open ? " open" : ""}>
      <summary>${label} (${encountered}/${entries.length} encountered)</summary>
      <div class="bestiary-table-scroll" tabindex="0" role="region" aria-label="${label} bestiary">
      <table class="bestiary-table">
        <thead><tr><th>Name</th><th>Seen</th><th>Kills</th><th>Hits</th><th>Deaths</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      </div>
    </details>`;
}

export function renderBestiary(result: AnalysisResult): void {
  const container = document.getElementById("bestiary");
  const section = document.getElementById("bestiary-section");
  if (!container || !section) return;

  if (result.bestiary.length === 0) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");

  const bosses = result.bestiary.filter((e) => e.isBoss);
  const enemies = result.bestiary.filter((e) => !e.isBoss);

  container.innerHTML = `
    <details class="bestiary-collapse">
      <summary class="bestiary-collapse-summary">${result.bestiaryEncountered}/${result.bestiaryTotal} entities encountered (${pct(result.bestiaryEncountered, result.bestiaryTotal)}%) — click to expand</summary>
      ${renderBestiaryGroup(bosses, "Bosses", false)}
      ${renderBestiaryGroup(enemies, "Regular Enemies", false)}
    </details>
  `;
}

const DEDUPLICATED_CATEGORIES = new Set(["characters", "challenges"]);

export function renderMissingUnlocks(
  missingUnlocks: MissingUnlocksResult,
): void {
  const container = document.getElementById("missing-unlocks");
  if (!container) return;

  if (missingUnlocks.totalMissing === 0) {
    container.innerHTML = `<p class="empty">All achievements unlocked!</p>`;
    return;
  }

  let html = "";
  for (const cat of missingUnlocks.categories) {
    if (cat.total === 0) continue;
    if (DEDUPLICATED_CATEGORIES.has(cat.category)) continue;

    const isComplete = cat.missing.length === 0;
    const pctVal = pct(cat.unlocked, cat.total);
    const openAttr = "";
    const completeClass = isComplete ? " complete" : "";

    let entriesHtml = "";
    if (!isComplete) {
      entriesHtml = `<div class="unlock-entries">`;
      for (const ach of cat.missing) {
        const url = achievementWikiUrl(ach.name, ach.id);
        const nameHtml = wikiLink(url, ach.name);
        entriesHtml += `<div class="unlock-entry"><span class="unlock-name">${nameHtml}</span><span class="unlock-how">${ach.unlockDescription}</span></div>`;
      }
      entriesHtml += `</div>`;
    }

    html += `
      <details class="unlock-category${completeClass}"${openAttr}>
        <summary>
          <span class="category-progress">
            ${isComplete ? "&#10003; " : ""}${cat.label}
            <span class="progress-bar"><span class="progress-fill" style="width:${pctVal}%"></span></span>
            <span class="progress-text">${cat.unlocked}/${cat.total}</span>
          </span>
        </summary>
        ${entriesHtml}
      </details>`;
  }

  container.innerHTML = html;
}

export function renderBossKillMilestones(
  milestones: BossKillMilestoneGroupStatus[],
): void {
  const section = document.getElementById("boss-milestones-section");
  const container = document.getElementById("boss-milestones");
  if (!section || !container) return;

  if (milestones.length === 0) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");

  let html = "";
  for (const group of milestones) {
    const done = group.milestones.filter((m) => m.unlocked).length;
    const total = group.milestones.length;
    const allDone = done === total;
    const pctVal = total === 0 ? "0" : ((done / total) * 100).toFixed(1);

    const killsLabel = group.killCountKnown
      ? `${group.currentKills} kills`
      : `${group.currentKills}+ kills (estimated)`;

    const renderRow = (m: (typeof group.milestones)[0]) => {
      const icon = m.unlocked ? "&#10003;" : "&#10007;";
      const stateClass = m.unlocked ? "unlocked" : "locked";
      const nextClass =
        !m.unlocked && group.nextMilestone?.achievementId === m.achievementId
          ? " next"
          : "";
      const milestoneUrl = achievementWikiUrl(m.name);
      const milestoneName = wikiLink(milestoneUrl, m.name);
      return `
        <div class="milestone-row ${stateClass}${nextClass}">
          <span class="milestone-icon">${icon}</span>
          <span class="milestone-kills">${m.kills} kills</span>
          <span class="milestone-name">${milestoneName}</span>
        </div>`;
    };

    const remaining = group.milestones.filter((m) => !m.unlocked);
    const completed = group.milestones.filter((m) => m.unlocked);
    const remainingRows = remaining.map(renderRow).join("");
    const completedRows = completed.map(renderRow).join("");

    const completedToggle =
      completed.length > 0 && remaining.length > 0
        ? `<details class="milestone-completed-toggle"><summary class="milestone-completed-summary">Show completed (${completed.length})</summary><div class="milestone-rows">${completedRows}</div></details>`
        : "";

    const openAttr = allDone ? "" : " open";
    const completeClass = allDone ? " complete" : "";

    // If all done, show all rows directly; otherwise show remaining first, then toggle for completed
    const rowsHtml = allDone
      ? `<div class="milestone-rows">${completedRows}</div>`
      : `<div class="milestone-rows">${remainingRows}</div>${completedToggle}`;

    html += `
      <details class="milestone-group${completeClass}"${openAttr}>
        <summary>
          <span class="milestone-summary">
            ${allDone ? "&#10003; " : ""}${wikiLink(bossWikiUrl(group.bossName), group.bossDisplayName)}
            <span class="progress-bar"><span class="progress-fill" style="width:${pctVal}%"></span></span>
            <span class="milestone-count">${done}/${total} — ${killsLabel}</span>
          </span>
        </summary>
        ${rowsHtml}
      </details>`;
  }

  container.innerHTML = html;
}
