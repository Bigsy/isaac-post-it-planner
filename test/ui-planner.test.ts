import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { analyze } from "../src/analyzer";
import { parseSaveFile } from "../src/parser";
import { wireExamples } from "../src/ui/examples";
import { renderActionPlan } from "../src/ui/planning";
import { renderCompletionDashboard } from "../src/ui/summary";

const dist = join(__dirname, "..", "dist");
const html = readFileSync(join(dist, "index.html"), "utf8");

function fixture(name: string) {
  const data = readFileSync(join(__dirname, "..", "sample-saves", name));
  return analyze(parseSaveFile(Uint8Array.from(data).buffer));
}

function stubElements(...ids: string[]) {
  const elements = new Map(
    ids.map((id) => {
      expect(html).toContain(`id="${id}"`);
      return [
        id,
        { innerHTML: "", onclick: () => {}, querySelector: () => null },
      ] as const;
    }),
  );
  vi.stubGlobal("document", {
    getElementById: (id: string) => elements.get(id),
  });
  return (id: string) => elements.get(id)!;
}

afterEach(() => vi.unstubAllGlobals());

it("cycles through example rewards with all three sprites available locally", () => {
  const el = stubElements("example-run", "example-next", "example-prev");
  wireExamples();
  for (const reward of ["Incubus", "Mom's Knife", "The D6", "Incubus"]) {
    const note = el("example-run").innerHTML;
    expect(note).toContain(reward);
    const sprites = [...note.matchAll(/<img src="([^"]+)"/g)];
    expect(sprites).toHaveLength(3);
    for (const [, src] of sprites)
      expect(existsSync(join(dist, src))).toBe(true);
    el("example-next").onclick();
  }
  el("example-prev").onclick();
  el("example-prev").onclick();
  expect(el("example-run").innerHTML).toContain("The D6");
});

it("links progress cards to available trackers for each save", () => {
  const el = stubElements("completion-dashboard");
  for (const filename of [
    "rep+persistentgamedata1.dat",
    "Rebirth_persistentgamedata.dat",
  ]) {
    const result = fixture(filename);
    renderCompletionDashboard(result);
    const cards = el("completion-dashboard").innerHTML;
    const links = [...cards.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
    expect(links).toContain("completion-grid-section");
    expect(links.includes("tainted-section")).toBe(
      result.dlcLevel === "repentance",
    );
    expect(links.includes("bestiary-section")).toBe(result.bestiary.length > 0);
    for (const id of links) expect(html).toContain(`id="${id}"`);
  }
});

it("distinguishes remaining goals from a fully unlocked save", () => {
  const el = stubElements("warnings", "tier-1", "tier-2-3", "later-goals");
  renderActionPlan(fixture("fixture-lategame-nearly-there.dat"));
  expect(el("tier-1").innerHTML).toContain('href="#ongoing-goals"');
  expect(el("later-goals").innerHTML).toContain('id="ongoing-goals"');
  renderActionPlan(fixture("fixture-lategame-clustered.dat"));
  expect(el("tier-1").innerHTML).toContain("All 637 achievements unlocked");
  expect(el("later-goals").innerHTML).not.toContain("ongoing-goals");
});
