/** Reveal collapsed content before the browser follows an in-page link. */
export function wireResultsNavigation(): void {
  document.getElementById("results")?.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    for (
      let node: HTMLElement | null = target;
      node;
      node = node.parentElement
    ) {
      if (node instanceof HTMLDetailsElement) node.open = true;
      if (node.classList.contains("tier3-overflow"))
        node.classList.remove("hidden");
    }
    const sectionDetails = target.querySelector<HTMLDetailsElement>(
      ":scope > .tracking-details",
    );
    if (sectionDetails) sectionDetails.open = true;
  });
}
