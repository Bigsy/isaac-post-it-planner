function renderFilterBar(
  containerId: string,
  filters: { label: string; value: string }[],
): string {
  return `<div class="filter-bar" data-target="${containerId}">${filters
    .map(
      (f, i) =>
        `<button class="filter-btn${i === 0 ? " active" : ""}" aria-pressed="${i === 0}" data-filter="${f.value}" type="button">${f.label}</button>`,
    )
    .join("")}</div>`;
}

function wireFilterBars(): void {
  document.querySelectorAll<HTMLElement>(".filter-bar").forEach((bar) => {
    const targetId = bar.dataset.target;
    if (!targetId) return;
    const container = document.getElementById(targetId);
    if (!container) return;

    bar.addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(
        ".filter-btn",
      );
      if (!btn) return;
      bar.querySelectorAll(".filter-btn").forEach((button) => {
        button.classList.remove("active");
        button.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      const filter = btn.dataset.filter ?? "all";

      // Toggle visibility on all items with data-status
      container.querySelectorAll<HTMLElement>("[data-status]").forEach((el) => {
        if (filter === "all" || el.dataset.status === filter) {
          el.classList.remove("filter-hidden");
        } else {
          el.classList.add("filter-hidden");
        }
      });

      // Toggle visibility on grouped headings/containers (challenges)
      container.querySelectorAll<HTMLElement>("[data-group]").forEach((el) => {
        if (filter === "all" || el.dataset.group === filter) {
          el.classList.remove("filter-hidden");
        } else {
          el.classList.add("filter-hidden");
        }
      });

      // Matching completed/unlocked rows must remain visible inside their disclosure.
      container
        .querySelectorAll<HTMLDetailsElement>(
          ".char-unlocked-toggle, .challenge-completed-toggle",
        )
        .forEach((details) => {
          if (details.classList.contains("char-unlocked-toggle")) {
            details.classList.toggle(
              "filter-hidden",
              filter !== "all" && filter !== "unlocked",
            );
          }
          if (filter === "unlocked" || filter === "completed")
            details.open = true;
        });

      // Toggle character group labels
      container
        .querySelectorAll<HTMLElement>(".char-group-label")
        .forEach((el) => {
          if (filter === "all") {
            el.classList.remove("filter-hidden");
          } else {
            el.classList.add("filter-hidden");
          }
        });
    });
  });
}

const MARK_FILTERS = [
  { label: "All", value: "all" },
  { label: "Recommended", value: "recommended" },
  { label: "Incomplete", value: "incomplete" },
  { label: "Near Complete", value: "near-complete" },
  { label: "Complete", value: "complete" },
];

export function renderFilters(hasTainted: boolean): void {
  const activeFilters = new Map<string, string>();
  document.querySelectorAll<HTMLElement>(".filter-bar").forEach((bar) => {
    const active = bar.querySelector<HTMLElement>(".filter-btn.active");
    if (bar.dataset.target && active?.dataset.filter)
      activeFilters.set(bar.dataset.target, active.dataset.filter);
    bar.remove();
  });
  const groups = [
    { id: "completion-grid", filters: MARK_FILTERS },
    ...(hasTainted
      ? [{ id: "tainted-completion-grid", filters: MARK_FILTERS }]
      : []),
    {
      id: "challenges",
      filters: [
        { label: "All", value: "all" },
        { label: "Recommended", value: "recommended" },
        { label: "Incomplete", value: "incomplete" },
        { label: "Completed", value: "completed" },
      ],
    },
    {
      id: "characters",
      filters: [
        { label: "All", value: "all" },
        { label: "Locked", value: "locked" },
        { label: "Unlocked", value: "unlocked" },
      ],
    },
  ];
  for (const { id, filters } of groups) {
    document
      .getElementById(id)
      ?.insertAdjacentHTML("beforebegin", renderFilterBar(id, filters));
  }
  wireFilterBars();
  document.querySelectorAll<HTMLElement>(".filter-bar").forEach((bar) => {
    const filter = activeFilters.get(bar.dataset.target ?? "");
    bar.querySelectorAll<HTMLButtonElement>(".filter-btn").forEach((button) => {
      if (button.dataset.filter === filter) button.click();
    });
  });
}
