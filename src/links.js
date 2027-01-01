import { escapeHtml as e } from "./lib.js";
export const arrow =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
export const outArrow =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>';
export const ext = (url, label, cls = "text-link") =>
  `<a class="${cls}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${label}${outArrow}</a>`;
export const hermesRepo = "https://github.com/NousResearch/hermes-agent";
export const ghPR = (n) => hermesRepo + "/pull/" + n;
export const home = "https://mohamadkanso.github.io/";
