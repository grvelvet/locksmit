import { BREAKPOINTS } from "./constants.js";

export function positionPopover(pop, triggerEl, maxW) {
  if (!pop || !triggerEl) return;
  if (window.innerWidth <= BREAKPOINTS.MOBILE_MAX_W || window.innerHeight <= BREAKPOINTS.LANDSCAPE_MAX_H) {
    pop.style.removeProperty("--pop-left");
    pop.style.removeProperty("--pop-top");
    return;
  }
  const rect = triggerEl.getBoundingClientRect();
  const popW = Math.min(maxW || 360, window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
  const spaceBelow = window.innerHeight - rect.bottom - 12;
  const top = spaceBelow >= 240
    ? rect.bottom + 6
    : Math.max(12, rect.top - Math.min(400, rect.top - 12) - 6);
  pop.style.setProperty("--pop-left", `${left}px`);
  pop.style.setProperty("--pop-top", `${top}px`);
}
