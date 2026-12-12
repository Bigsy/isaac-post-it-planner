import { BOSS_NAMES, COMPLETION_MARKS } from "../data/characters";
import { getItemValue } from "../data/item-values";
import { BOSS_ICON_SLUG, CHARACTER_SPRITE } from "../data/sprites";
import { $ } from "./shared";

const examples = [
  { character: "Lilith", boss: "Hush" },
  { character: "Isaac", boss: "Satan" },
  { character: "???", boss: "Isaac" },
] as const;

export function wireExamples(): void {
  let index = 0;
  function showExample(offset: number): void {
    index = (index + offset + examples.length) % examples.length;
    const { character, boss } = examples[index];
    const id = COMPLETION_MARKS[character][BOSS_NAMES.indexOf(boss)];
    const item = id && getItemValue(id);
    if (!item) return;

    $("example-run").innerHTML = `
      <div class="matchup">
        <span><img src="img/examples/${CHARACTER_SPRITE[character]}.png" width="96" height="96" alt="">${character}</span>
        <b>vs</b>
        <span><img src="img/examples/${BOSS_ICON_SLUG[boss]}.png" width="96" height="96" alt="">${boss}</span>
      </div>
      <div class="example-reward">
        <img src="img/examples/${id}.png" width="64" height="64" alt="">
        <span>Unlocks<strong>${item.itemName}</strong></span>
        <span class="grade">${item.quality[0].toUpperCase()}<span class="sr-only"> tier</span></span>
      </div>`;
  }

  $("example-prev").onclick = () => showExample(-1);
  $("example-next").onclick = () => showExample(1);
  showExample(0);
}
