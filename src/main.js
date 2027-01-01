import {
  escapeHtml as e,
  filterRecords,
  displayDate,
  diffHtml,
} from "./lib.js";
import { arrow, outArrow, ext, hermesRepo, ghPR } from "./links.js";
import {
  archiveSearch,
  archiveState,
  defaultStatus,
  filterOptions,
  legacyPage,
} from "./navigation.js";
const $ = (s) => document.querySelector(s);
const base = import.meta.env.BASE_URL;
const page = $("#main").dataset.page;
const state = archiveState(location.search);
const pageSize = 8;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let motion = !reduced.matches;
let data, loading, lastFocus, toastTimer;
const dialog = $("#detail-dialog");
const outcomeLabel = (p) =>
  p.landed
    ? p.landed.direct
      ? "Merged directly"
      : p.landed.kind === "authored"
        ? "Authored"
        : "Co-authored"
    : p.status;

// Static pages need no archive download until a visitor opens a record.
async function loadData() {
  if (data) return data;
  if (!loading) {
    loading = fetch(base + "data/contributions.json?v=20270101")
      .then((res) => {
        if (!res.ok) throw new Error("Contribution index unavailable");
        return res.json();
      })
      .finally(() => {
        loading = null;
      });
  }
  data = await loading;
  return data;
}
function selectFeature(tab, updateUrl = true) {
  for (const t of document.querySelectorAll("[data-feature]")) {
    const active = t === tab;
    t.setAttribute("aria-selected", String(active));
    t.tabIndex = active ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !active;
  }
  if (updateUrl) {
    const id = tab.getAttribute("aria-controls").slice(5);
    history.replaceState(
      null,
      "",
      location.pathname + (tab.dataset.feature === "0" ? "" : "?case=" + id),
    );
  }
}
function wireDiagram() {
  const hint = $("#map-caption"),
    original = hint.textContent;
  const svg = $(".diagram svg");
  const transition = (el, active) => {
    const path = svg.querySelector(
      '[data-proposal="' + el.dataset.record + '"]',
    );
    path?.classList.toggle("highlight", active);
    hint.textContent = active
      ? "#" + el.dataset.record + " · " + el.dataset.topic
      : original;
  };
  for (const a of svg.querySelectorAll("[data-record]")) {
    a.addEventListener("pointerenter", () => transition(a, true));
    a.addEventListener("pointerleave", () => transition(a, false));
    a.addEventListener("focus", () => transition(a, true));
    a.addEventListener("blur", () => transition(a, false));
  }
}
function updateFilter() {
  document.querySelector("#status-filter").innerHTML = filterOptions[state.tab]
    .map(([v, l]) => `<option value="${v}">${l}</option>`)
    .join("");
  document.querySelector("#status-filter").value = state.status;
}
function renderArchive() {
  const items = filterRecords(data, state.tab, state.query, state.status);
  const recordFor = (sha) =>
    data.integrations.find((entry) => entry.commits.includes(sha));
  if (state.tab === "commits" && !["all", "pr"].includes(state.status))
    items.sort((a, b) =>
      recordFor(b.sha).date.localeCompare(recordFor(a.sha).date),
    );
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  state.page = Math.min(state.page, pages);
  const slice = items.slice((state.page - 1) * pageSize, state.page * pageSize);
  const search = archiveSearch(state);
  if (location.search !== search)
    history.replaceState(
      history.state,
      "",
      location.pathname + search + location.hash,
    );

  document
    .querySelector("#archive-panel")
    .setAttribute("aria-labelledby", `archive-tab-${state.tab}`);
  $("#archive-explainer").textContent = {
    prs: "Open a proposal to see which changes reached the main branch and who received credit.",
    commits:
      state.status === "all" || state.status === "pr"
        ? "The archive includes original patches and their final versions. Only credited commits on main count towards the total."
        : "Select a commit to read its code on GitHub, or open the linked proposal to trace its history.",
    issues:
      "Related community reports from the October 2026 review. Statuses reflect that review.",
    mentions:
      "An October 2026 snapshot of public mentions, including reviews, coordination and criticism.",
  }[state.tab];
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.setAttribute("aria-selected", String(b.dataset.tab === state.tab));
    b.tabIndex = b.dataset.tab === state.tab ? 0 : -1;
  });
  const head =
    state.tab === "prs"
      ? ["Ref", "Contribution", "Area", "Outcome"]
      : state.tab === "commits"
        ? ["Commit", "Change", "Attribution", "Proposal"]
        : state.tab === "issues"
          ? ["Issue", "Reported problem", "Filed by", "State"]
          : ["Source", "Mention context", "By", "Type"];
  const rows = slice
    .map((item) => {
      if (state.tab === "prs")
        return `<tr><td class="ref">#${item.number}</td><td><button class="row-title" data-detail="${item.number}">${e(item.title)} ${outArrow}</button><small class="row-subtitle">${e(item.summary)}</small></td><td class="area-cell">${e(item.area)}</td><td><span class="status ${item.status.replaceAll(" ", "-")}">${e(outcomeLabel(item))}</span>${item.landed ? `<small class="row-subtitle">${item.landed.direct ? "merged directly" : `via #${item.landed.via}`}${item.state === "open" ? "<br>original pr open" : ""}</small>` : ""}</td></tr>`;
      if (state.tab === "commits") {
        const source = recordFor(item.sha),
          number = source?.original || item.prs[0];
        const heading = source?.title || item.title;
        const caption = source
          ? source.commits.length > 1
            ? item.title
            : "Merged " +
              displayDate(source.date) +
              " · " +
              (item.files?.length || 0) +
              (item.files?.length === 1 ? " file" : " files")
          : displayDate(item.date);
        return `<tr><td class="ref">${ext(item.url, item.sha.slice(0, 7))}</td><td>${ext(item.url, e(heading), "row-title")}<small class="row-subtitle">${e(caption)}</small></td><td class="area-cell">${e(item.onMain ? (item.role === "author on main" ? "Authored" : "Co-authored") : "Proposal history")}</td><td>${number ? `<button class="text-link" data-detail="${number}">#${number} ${outArrow}</button>` : "—"}</td></tr>`;
      }
      if (state.tab === "issues")
        return `<tr><td class="ref">#${item.number}</td><td>${ext(item.url, e(item.title), "row-title")}<small class="row-subtitle">${item.prs.length ? "Related " + item.prs.map((n) => "#" + n).join(", ") : "related upstream discussion"}</small></td><td class="area-cell">${e(item.author)}</td><td><span class="status ${item.state}">${item.state}</span></td></tr>`;
      return `<tr><td class="ref">#${item.number}</td><td>${ext(item.url, e(item.title), "row-title")}<small class="row-subtitle">${e(item.credit)}</small></td><td class="area-cell">@${e(item.by)}</td><td>${e(item.kind)}</td></tr>`;
    })
    .join("");
  document.querySelector("#archive-table").innerHTML = items.length
    ? `<div class="table-scroll"><table><caption class="sr-only">${state.tab} contribution archive</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`
    : `<div class="empty-state"><h3>No matching records</h3><p>Try a topic, PR number or commit hash.</p><button id="clear-filters" class="button">Clear filters ${arrow}</button></div>`;
  document.querySelector("#result-count").textContent = items.length
    ? `${(state.page - 1) * pageSize + 1}–${Math.min(state.page * pageSize, items.length)} of ${items.length} records`
    : "0 records";
  document.querySelector("#page-label").textContent =
    `${state.page} / ${pages}`;
  document.querySelector("#prev-page").disabled = state.page === 1;
  document.querySelector("#next-page").disabled = state.page === pages;
}
function changeTab(tab, filter = defaultStatus(tab)) {
  state.tab = tab;
  state.status = filter;
  state.page = 1;
  state.query = "";
  document.querySelector("#search").value = "";
  updateFilter();
  renderArchive();
}
function setMotion(value) {
  motion = value;
  document.documentElement.dataset.motion = String(value);
  const b = document.querySelector("#motion-toggle");
  if (b) {
    const label = value ? "Pause animation" : "Play animation";
    b.setAttribute("aria-label", label);
    b.title = label;
    b.innerHTML = value
      ? '<svg viewBox="0 0 20 20"><path d="M7 4v12m6-12v12" stroke-width="2"/></svg>'
      : '<svg viewBox="0 0 20 20"><path d="M6 4l9 6-9 6z" fill="currentColor"/></svg>';
    b.setAttribute("aria-pressed", String(value));
  }
}
function showToast(text) {
  clearTimeout(toastTimer);
  const t = document.querySelector("#toast");
  const dialog = document.querySelector("#detail-dialog");
  (dialog.open ? dialog : document.body).append(t);
  t.textContent = text;
  t.classList.add("visible");
  toastTimer = setTimeout(() => t.classList.remove("visible"), 2400);
}

function loadRecord(number) {
  const p = data.prs.find((p) => p.number === number);
  if (!p) {
    $("#detail-content").innerHTML =
      `<div class="detail-top"><span>Contribution record</span><button class="close-detail">Close ×</button></div><div class="detail-body"><h2 id="detail-title">Record unavailable</h2><p>This record is outside the current archive.</p>${ext(ghPR(number), "Look up this pull request")}</div>`;
    return;
  }
  const role = p.landed
    ? `<p class="detail-outcome">${e(p.landed.note)}</p>${ext(p.landed.url, p.landed.direct ? `Merged directly as #${p.landed.via}` : `Merged through #${p.landed.via}`, "button")}${p.landed.also.map((a) => ext(a.url, `earlier credit in #${a.number}`)).join("")}`
    : p.pending
      ? `<p class="detail-outcome">A maintainer has a related integration open at #${p.pending.number}. It is excluded from the count.</p>${ext(p.pending.url, "View the integration", "button")}`
      : `<p class="detail-outcome">${p.state === "open" ? "This proposal is still open and excluded from the main-branch count." : "This proposal closed without a verified commit credit on the main branch."}</p>${p.alternative ? ext(p.alternative, "related maintainer decision", "button") : ""}`;
  document.querySelector("#detail-content").innerHTML =
    `<div class="detail-top"><span>Contribution record / #${p.number}</span><button class="close-detail" aria-label="close contribution record">Close <span aria-hidden="true">×</span></button></div><div class="detail-body"><p class="overline">${e(p.area)} · ${displayDate(p.created)}</p><h2 id="detail-title">${e(p.title[0].toUpperCase() + p.title.slice(1))}</h2><p class="detail-summary">${e(p.summary)}</p><div class="detail-badges"><span class="status ${p.status.replaceAll(" ", "-")}">${p.status}</span><span>Original PR · ${p.state}</span><span>${p.commits.length} ${p.commits.length === 1 ? "commit" : "commits"}</span></div>${role}<div class="detail-links">${ext(p.url, "Original PR")}${ext(`${p.url}/files`, "Full diff")}<button class="text-link" id="copy-record" data-number="${p.number}">Copy record link ${arrow}</button></div>${p.issues.length ? `<h3>Related reports</h3><div class="detail-links">${p.issues.map((n) => ext(`https://github.com/NousResearch/hermes-agent/issues/${n}`, `#${n}`)).join("")}</div>` : ""}<h3>Files changed</h3><ul class="file-list">${p.files.map((f) => `<li><code>${e(f.path)}</code><span>+${f.additions} / −${f.deletions}</span></li>`).join("")}</ul>${p.snippet ? `<div class="code-panel"><div class="code-heading">Original PR excerpt / ${e(p.snippet.path)}</div><pre tabindex="0"><code>${diffHtml(p.snippet.text)}</code></pre><p>Excerpt from the original proposal. The merged code may differ.</p></div>` : ""}<h3>Commit trail</h3><ul class="commit-list">${p.commits
      .map((sha) => {
        const c = data.commits.find((x) => x.sha === sha);
        return `<li>${ext(c?.url || `https://github.com/NousResearch/hermes-agent/commit/${sha}`, `${sha.slice(0, 7)} · ${e(c?.title || "commit")}`)}</li>`;
      })
      .join("")}</ul>${
      p.landed
        ? `<h3>Credited on main</h3><ul class="commit-list">${p.landed.commits
            .map((sha) => {
              const c = data.commits.find((x) => x.sha === sha);
              return `<li>${ext(c.url, `${sha.slice(0, 7)} · ${e(c.role)}`)}</li>`;
            })
            .join("")}</ul>`
        : ""
    }<h3>Review and discussion</h3>${p.feedback.length ? `<ul class="feedback-list">${p.feedback.map((f) => `<li>${ext(f.url, `@${e(f.by)} · ${f.kind}`)}<span>${f.automated ? "AI-assisted review" : "Public GitHub discussion"}</span></li>`).join("")}</ul>` : "<p>See the original pull request for discussion.</p>"}<p class="detail-footnote">Checked ${displayDate(data.checkedAt)}. See GitHub for later updates.</p></div>`;
}

// An in-site record gets its own history entry. A shared link can be the
// first page in a tab, so closing that one removes just its fragment.
function closeDetail() {
  if (history.state?.hermesOverlay && /^#pr-\d+$/.test(location.hash)) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    dialog.close();
  }
}
async function syncRecord() {
  const legacy = legacyPage(location.hash);
  if (legacy) {
    location.replace(base + legacy);
    return;
  }
  const match = location.hash.match(/^#pr-(\d+)$/);
  if (!match) {
    if (dialog.open) dialog.close();
    return;
  }
  const number = Number(match[1]);
  if (!dialog.open) {
    lastFocus = document.activeElement;
    $("#detail-content").innerHTML =
      '<div class="detail-top"><span id="detail-title" role="status">Loading contribution…</span><button class="close-detail">Close ×</button></div>';
    dialog.showModal();
  }
  try {
    await loadData();
    if (location.hash !== match[0] || !dialog.open) return;
    loadRecord(number);
  } catch (error) {
    if (location.hash !== match[0] || !dialog.open) return;
    console.error("Unable to open contribution", number, error);
    $("#detail-content").innerHTML =
      `<div class="detail-top"><span id="detail-title">Unable to load this record</span><button class="close-detail">Close ×</button></div><div class="detail-body">${ext(ghPR(number), "View the original on GitHub")}</div>`;
  }
  dialog.scrollTop = 0;
  $(".close-detail").focus({ preventScroll: true });
}

function wireEvents() {
  document.addEventListener("click", async (event) => {
    const b = event.target.closest("button,a");
    if (
      !b ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    const record =
      b.dataset.detail || b.getAttribute("href")?.match(/^#pr-(\d+)$/)?.[1];
    if (record) {
      event.preventDefault();
      history.pushState({ hermesOverlay: true }, "", "#pr-" + record);
      await syncRecord();
      return;
    }
    if (b.hasAttribute("data-feature")) selectFeature(b);
    if (b.dataset.tab) changeTab(b.dataset.tab);
    if (b.classList.contains("close-detail")) closeDetail();
    if (b.id === "motion-toggle") setMotion(!motion);
    if (b.id === "next-page") {
      state.page++;
      renderArchive();
      $("#archive-panel").scrollIntoView({ block: "start" });
    }
    if (b.id === "prev-page") {
      state.page--;
      renderArchive();
      $("#archive-panel").scrollIntoView({ block: "start" });
    }
    if (b.id === "clear-filters") {
      state.query = "";
      state.status = defaultStatus(state.tab);
      state.page = 1;
      document.querySelector("#search").value = "";
      updateFilter();
      renderArchive();
    }
    if (b.id === "copy-record") {
      try {
        await navigator.clipboard.writeText(
          `${location.origin}${base}archive/#pr-${b.dataset.number}`,
        );
        showToast("Record link copied");
      } catch {
        showToast("Copy the link from your address bar");
      }
    }
  });
  document.querySelectorAll('[role="tablist"]').forEach((list) =>
    list.addEventListener("keydown", (event) => {
      if (
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
        ].includes(event.key)
      )
        return;
      event.preventDefault();
      const tabs = [...list.querySelectorAll('[role="tab"]')];
      let i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      i =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : (i +
                (["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1) +
                tabs.length) %
              tabs.length;
      tabs[i].click();
      tabs[i].focus();
    }),
  );
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        closeDetail();
    }
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDetail();
  });
  dialog.addEventListener("close", () => {
    lastFocus?.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", syncRecord);
}

async function startArchive() {
  const browser = $("#archive-browser");
  try {
    await loadData();
  } catch {
    browser.innerHTML = `<p class="empty-state">Unable to load the archive. <button class="text-link" id="retry">Try again ${arrow}</button></p>`;
    browser.inert = false;
    browser.setAttribute("aria-busy", "false");
    $("#retry").onclick = () => location.reload();
    return;
  }
  updateFilter();
  $("#search").value = state.query;
  renderArchive();
  browser.inert = false;
  browser.setAttribute("aria-busy", "false");
  document.querySelector("#search").addEventListener("input", (event) => {
    state.query = event.target.value;
    state.page = 1;
    renderArchive();
  });
  document
    .querySelector("#status-filter")
    .addEventListener("change", (event) => {
      state.status = event.target.value;
      state.page = 1;
      renderArchive();
    });
}

function init() {
  wireEvents();
  if (page === "overview") {
    wireDiagram();
    setMotion(motion);
    reduced.addEventListener("change", (event) => {
      if (event.matches) setMotion(false);
    });
  } else if (page === "archive") {
    startArchive();
  } else if (page === "work") {
    const id = new URLSearchParams(location.search).get("case");
    const selected = [...document.querySelectorAll("[data-feature]")].find(
      (tab) => tab.getAttribute("aria-controls") === "case-" + id,
    );
    if (selected) selectFeature(selected, false);
  }
  syncRecord();
}
init();
