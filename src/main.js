import "./style.css";
import diagram from "./contributions.svg?raw";
import {
  escapeHtml as e,
  filterRecords,
  displayDate,
  diffHtml,
} from "./lib.js";

const $ = (s) => document.querySelector(s);
const arrow =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const outArrow =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>';
const ext = (url, label, cls = "text-link") =>
  `<a class="${cls}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${label}${outArrow}</a>`;
const hermesRepo = "https://github.com/NousResearch/hermes-agent";
const ghPR = (n) => hermesRepo + "/pull/" + n;
const home = "https://mohamadkanso.github.io/";
const outcomeLabel = (p) =>
  p.landed
    ? p.landed.direct
      ? "Merged directly"
      : p.landed.kind === "authored"
        ? "Authored"
        : "Co-authored"
    : p.status;
const state = {
  tab: "commits",
  status: "landed",
  query: "",
  page: 1,
  feature: 0,
};
const pageSize = 8;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let motion = !reduced.matches;
let data, lastFocus, toastTimer;
const cases = [
  [
    118406,
    "Agent memory",
    "Protecting conversation history",
    "When a model declined to summarise a conversation, Hermes could save the refusal in place of the original messages.",
    "The compressor now detects a refusal and keeps the conversation intact so the agent can retry.",
  ],
  [
    131651,
    "User instructions",
    "Preserving instructions mid-task",
    "A user could redirect an agent near the end of a task and lose that instruction if a background event arrived at the same time.",
    "The gateway now delivers the instruction first and returns the waiting event to the front of the queue.",
  ],
  [
    121722,
    "Permissions",
    "Keeping access rules separate",
    "A gateway running several profiles could read command permissions from the wrong profile.",
    "Each command now uses the policy for the profile handling the message. Missing settings prevent the command from running.",
  ],
  [
    112833,
    "Model responses",
    "Recovering an empty model response",
    "On some providers, a model could finish with an empty reply and expose its internal reasoning to the user.",
    "The response handler distinguishes providers that deliberately return answers in that field. Other providers use the empty-response recovery path.",
  ],
  [
    110933,
    "Updates",
    "Preserving custom skills",
    "Updating Hermes could remove skills a user had added alongside the bundled ones.",
    "The updater tracks which skill folders ship with Hermes and keeps user additions when refreshing the distribution.",
  ],
  [
    119085,
    "Desktop sessions",
    "Finding sessions across gateways",
    "With several local and remote connections, the desktop sidebar could show sessions from just one gateway.",
    "The sidebar gathers sessions across connections and keeps each one associated with the correct local or remote gateway.",
  ],
];
async function init() {
  const res = await fetch(
    `${import.meta.env.BASE_URL}data/contributions.json?v=20270101`,
  );
  if (!res.ok) throw new Error("Contribution index unavailable");
  data = await res.json();
  renderPage();
  wireEvents();
  renderFeature();
  renderArchive();
  wireDiagram();
  setMotion(motion);
  openHash();
  if (location.hash && !location.hash.startsWith("#pr-"))
    requestAnimationFrame(() =>
      document.getElementById(location.hash.slice(1))?.scrollIntoView(),
    );
}
function renderPage() {
  const m = data.metrics,
    total = m.authoredMain + m.coauthoredMain;
  $("#app").innerHTML = `
 <header id="top" class="frame">
  <a class="mark" href="${home}" aria-label="Mohamad Kanso portfolio"><svg width="49" height="25" viewBox="0 0 49 25" aria-hidden="true"><path fill="currentColor" d="M0 23 5 2h4.3l4.2 13.1L24 2h4.4l-5 21h-4.5L22 10 12 22 7.7 9 4.4 23zm25.5 0 5-21h4.2l-2.1 8.7L43.5 2H49L36.8 12.2l8.4 10.8h-5.6l-8-10.2L29.7 23z"/></svg></a>
  <nav aria-label="Main navigation"><a href="#work">Selected work</a><a href="#archive" data-jump="commits" data-filter="landed">Archive</a><a href="#credits">Credits</a><a href="#method">Method</a></nav>
  <div class="ends"><a class="portfolio" href="${home}">Portfolio ${outArrow}</a>${ext(hermesRepo, "GitHub", "button")}</div>
 </header>
 <div class="frame">
 <section class="hero" aria-labelledby="name">
  <p class="eyebrow">Mohamad Kanso <span>/</span> Open-source contributions</p>
  <h1 id="name"><img src="${import.meta.env.BASE_URL}hermes.svg" width="56" height="56" alt="">Hermes Agent</h1>
  <div class="flow rule">
   <div class="diagram">${diagram}</div>
   <a class="total" href="#archive" data-jump="commits" data-filter="landed"><strong>${total}</strong><span>commits on main</span></a>
  </div>
  <div class="key rule">
   <button class="key-author" data-scope="author"><i></i>${m.authoredMain} authored</button><button data-scope="coauthor"><i></i>${m.coauthoredMain} co-authored</button>
   <span id="map-caption">${m.landed} proposals</span>
   <button id="motion-toggle"></button>
  </div>
  <div class="intro">
   <p>Contributed fixes to how Nous Research’s AI agent remembers conversations, handles interruptions and manages access across profiles.</p>
   <div class="actions"><a class="button" href="#work">Explore fixes <span aria-hidden="true">↓</span></a><a class="button subtle" href="#archive" data-jump="prs" data-filter="landed">View ${m.landed} proposals</a></div>
  </div>
 </section>
 <section id="work" class="block">
  <div class="section-top"><h2>Selected work</h2>${ext(hermesRepo + "/pulls?q=is%3Apr+author%3AMohamadKanso", "All pull requests")}</div>
  <div class="work-grid rule">
   <div class="topics" role="tablist" aria-label="Selected contributions">${cases.map(([id, label], i) => `<button id="feature-tab-${i}" data-feature="${i}" role="tab" aria-controls="feature-panel" aria-selected="${i === 0}">${label}${arrow}</button>`).join("")}</div>
   <div id="feature-panel" role="tabpanel"></div>
  </div>
 </section>
 <section class="block archive" id="archive">
  <div class="section-top"><h2>Contribution archive</h2><a class="text-link" download="hermes-contributions.json" href="${import.meta.env.BASE_URL}data/contributions.json?v=20270101">Download JSON <span aria-hidden="true">↓</span></a></div>
  <div class="archive-tabs rule" role="tablist" aria-label="Archive type">
   ${[
     ["commits", "Commits"],
     ["prs", "Pull requests"],
     ["issues", "Issues"],
     ["mentions", "Mentions"],
   ]
     .map(
       ([id, label]) =>
         `<button role="tab" id="archive-tab-${id}" data-tab="${id}" aria-selected="${id === state.tab}" aria-controls="archive-panel">${label}</button>`,
     )
     .join("")}
  </div>
  <div class="archive-controls"><label class="search-wrap"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/></svg><span class="sr-only">Search the archive</span><input id="search" type="search" placeholder="Search by topic or reference" autocomplete="off"></label><select id="status-filter" aria-label="Filter results"></select></div>
  <p class="archive-explainer" id="archive-explainer"></p>
  <div id="archive-panel" role="tabpanel" aria-labelledby="archive-tab-commits"><div id="archive-table"></div></div>
  <div class="pagination"><p id="result-count" aria-live="polite"></p><div><button id="prev-page" aria-label="Previous archive page">${arrow}</button><span id="page-label"></span><button id="next-page" aria-label="Next archive page">${arrow}</button></div></div>
 </section>
 <section id="credits" class="block">
  <div class="section-top"><h2>Maintainer credits</h2><a class="text-link" href="#archive" data-jump="mentions">All mentions ${arrow}</a></div>
  <div class="quotes rule">${data.quotes
    .slice(0, 3)
    .map(
      (q) =>
        `<article><span>${e(q.label)}</span><blockquote>“${e(q.quote)}”</blockquote>${ext(q.url, "@" + e(q.by) + " · #" + q.pr)}</article>`,
    )
    .join("")}</div>
  <details class="credit-ledger"><summary>Read ${data.cofounderTrail.length} references from the co-founder</summary>
    <ol>${[...data.cofounderTrail]
      .reverse()
      .map(
        (item) =>
          `<li><div><strong>${e(item.label)}</strong><blockquote>“${e(item.quote)}”</blockquote></div><div>${ext(item.originalUrl, "Proposal #" + item.original)}${ext(item.sourceUrl, "Source #" + item.via)}</div></li>`,
      )
      .join("")}</ol>
  </details>
  <details><summary>More review comments</summary><div class="quotes">${data.quotes
    .slice(3)
    .map(
      (q) =>
        `<article><span>${e(q.label)}</span><blockquote>“${e(q.quote)}”</blockquote>${ext(q.url, "@" + e(q.by) + " · #" + q.pr)}</article>`,
    )
    .join("")}</div></details>
 </section>
 <section class="block" id="method"><h2>How the count works</h2>
  <div class="method rule"><article><h3>${total} commits</h3><p>Each commit on the main branch counts once. GitHub records Mohamad Kanso as author on ${m.authoredMain} commits and co-author on ${m.coauthoredMain}.</p></article>
   <article><h3>${m.landed} proposals</h3><p>Maintainers merged <a href="#pr-119085">one proposal directly</a> and integrated work from ${m.landed - 1} others through separate pull requests. A proposal can lead to several commits.</p></article>
   <article><h3>${m.prs} pull requests</h3><p>Of ${m.prs} submissions, ${m.openPRs} were open on ${displayDate(data.checkedAt)}. Two additional fixes <a href="${ghPR(126179)}">credited in a review</a> are excluded from the commit count.</p></article>
  </div>
 </section>
 <footer><a class="mark" href="${home}" aria-label="Portfolio"><svg width="49" height="25" viewBox="0 0 49 25" aria-hidden="true"><path fill="currentColor" d="M0 23 5 2h4.3l4.2 13.1L24 2h4.4l-5 21h-4.5L22 10 12 22 7.7 9 4.4 23zm25.5 0 5-21h4.2l-2.1 8.7L43.5 2H49L36.8 12.2l8.4 10.8h-5.6l-8-10.2L29.7 23z"/></svg></a><span>Mohamad Kanso · Independent contributor</span><a href="#top">Back to top ↑</a></footer></div>`;
}
function renderFeature() {
  const [id, topic, title, before, after] = cases[state.feature],
    p = data.prs.find((p) => p.number === id),
    f = data.features.find((v) => v.id === id),
    l = p.landed;
  document.querySelectorAll("[data-feature]").forEach((t, i) => {
    t.setAttribute("aria-selected", String(i === state.feature));
    t.tabIndex = i === state.feature ? 0 : -1;
  });
  const target = $("#feature-panel");
  target.setAttribute("aria-labelledby", "feature-tab-" + state.feature);
  target.innerHTML = `<div class="entry-meta"><span>${l.direct ? "Merged directly" : l.kind === "authored" ? "Authored" : "Co-authored"}</span><span>${displayDate(l.date)}</span></div>
 <h3>${title}</h3><p>${before}</p><p>${after}</p>
 <div class="actions"><button data-detail="${id}" class="button">View record <span aria-hidden="true">↗</span></button>${ext(l.url, "Merged fix #" + l.via)}</div>
 <details><summary>Code changes</summary><div class="lineage">${p.issues.length ? ext(hermesRepo + "/issues/" + p.issues[0], "Issue #" + p.issues[0]) : ""}${ext(p.url, "Proposal #" + id)}${ext(f.snippet.url, "Commit " + f.sha.slice(0, 7))}</div>
 <div class="code-panel"><div class="code-heading">${e(f.snippet.path)}</div><pre tabindex="0" aria-label="Merged code excerpt"><code>${diffHtml(f.snippet.text)}</code></pre></div></details>`;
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
      ? "#" +
        el.dataset.record +
        " · " +
        data.integrations.find((i) => i.original === +el.dataset.record).title
      : original;
  };
  for (const a of svg.querySelectorAll("[data-record]")) {
    a.addEventListener("pointerenter", () => transition(a, true));
    a.addEventListener("pointerleave", () => transition(a, false));
    a.addEventListener("focus", () => transition(a, true));
    a.addEventListener("blur", () => transition(a, false));
  }
  for (const btn of document.querySelectorAll("[data-scope]"))
    btn.onclick = () => {
      changeTab("commits", btn.dataset.scope);
      location.hash = "archive";
    };
}

const filterOptions = {
  prs: [
    ["all", "All proposals"],
    ["landed", "Credited on main"],

    ["open", "Open proposals"],
    ["closed", "Closed without credit"],
  ],
  commits: [
    ["all", "All commit records"],
    ["landed", "Credited on main"],
    ["author", "Authored on main"],
    ["coauthor", "Co-authored on main"],
    ["pr", "Proposal history"],
  ],
  issues: [
    ["all", "All related issues"],
    ["open", "open"],
    ["closed", "closed"],
  ],
  mentions: [
    ["all", "All mentions"],
    ["teknium1", "By Teknium"],
  ],
};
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
  if (document.querySelector("#status-filter").options.length === 0)
    updateFilter();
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
      ? ["ref", "contribution", "area", "outcome"]
      : state.tab === "commits"
        ? ["Commit", "Change", "Attribution", "Proposal"]
        : state.tab === "issues"
          ? ["issue", "reported problem", "filed by", "state"]
          : ["source", "mention context", "by", "type"];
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
    : `<div class="empty-state"><h3>No matching records</h3><p>Try a topic, PR number or commit hash.</p><button id="clear-filters" class="button">clear filters ${arrow}</button></div>`;
  document.querySelector("#result-count").textContent = items.length
    ? `${(state.page - 1) * pageSize + 1}–${Math.min(state.page * pageSize, items.length)} of ${items.length} records`
    : "0 records";
  document.querySelector("#page-label").textContent =
    `${state.page} / ${pages}`;
  document.querySelector("#prev-page").disabled = state.page === 1;
  document.querySelector("#next-page").disabled = state.page === pages;
}
function changeTab(tab, filter = "all") {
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
function openHash() {
  const match = location.hash.match(/^#pr-(\d+)$/);
  if (match) showDetail(+match[1]);
  else if ($("#detail-dialog").open) $("#detail-dialog").close();
  if (location.hash === "#approach") $("#method").scrollIntoView();
}
function showDetail(number) {
  const p = data.prs.find((p) => p.number === number);
  if (!p) return;
  const dialog = document.querySelector("#detail-dialog");
  if (!dialog.open) lastFocus = document.activeElement;
  const role = p.landed
    ? `<p class="detail-outcome">${e(p.landed.note)}</p>${ext(p.landed.url, p.landed.direct ? `Merged directly as #${p.landed.via}` : `Merged through #${p.landed.via}`, "button")}${p.landed.also.map((a) => ext(a.url, `earlier credit in #${a.number}`)).join("")}`
    : p.pending
      ? `<p class="detail-outcome">a maintainer has a related integration open at #${p.pending.number}. it has not been counted as landed.</p>${ext(p.pending.url, "view the integration", "button")}`
      : `<p class="detail-outcome">${p.state === "open" ? "This proposal is still open and excluded from the main-branch count." : "This proposal closed without a verified commit credit on the main branch."}</p>${p.alternative ? ext(p.alternative, "related maintainer decision", "button") : ""}`;
  document.querySelector("#detail-content").innerHTML =
    `<div class="detail-top"><span>Contribution record / #${p.number}</span><button class="close-detail" aria-label="close contribution record">Close <span aria-hidden="true">×</span></button></div><div class="detail-body"><p class="overline">${e(p.area)} · ${displayDate(p.created)}</p><h2 id="detail-title">${e(p.title[0].toUpperCase() + p.title.slice(1))}</h2><p class="detail-summary">${e(p.summary)}</p><div class="detail-badges"><span class="status ${p.status.replaceAll(" ", "-")}">${p.status}</span><span>Original PR · ${p.state}</span><span>${p.commits.length} ${p.commits.length === 1 ? "commit" : "commits"}</span></div>${role}<div class="detail-links">${ext(p.url, "Original PR")}${ext(`${p.url}/files`, "Full diff")}<button class="text-link" id="copy-record" data-number="${p.number}">Copy record link ${arrow}</button></div>${p.issues.length ? `<h3>related reports</h3><div class="detail-links">${p.issues.map((n) => ext(`https://github.com/NousResearch/hermes-agent/issues/${n}`, `#${n}`)).join("")}</div>` : ""}<h3>files changed</h3><ul class="file-list">${p.files.map((f) => `<li><code>${e(f.path)}</code><span>+${f.additions} / −${f.deletions}</span></li>`).join("")}</ul>${p.snippet ? `<div class="code-panel"><div class="code-heading">Original PR excerpt / ${e(p.snippet.path)}</div><pre tabindex="0"><code>${diffHtml(p.snippet.text)}</code></pre><p>Excerpt from the original proposal. The merged code may differ.</p></div>` : ""}<h3>commit trail</h3><ul class="commit-list">${p.commits
      .map((sha) => {
        const c = data.commits.find((x) => x.sha === sha);
        return `<li>${ext(c?.url || `https://github.com/NousResearch/hermes-agent/commit/${sha}`, `${sha.slice(0, 7)} · ${e(c?.title || "commit")}`)}</li>`;
      })
      .join("")}</ul>${
      p.landed
        ? `<h3>credited on main</h3><ul class="commit-list">${p.landed.commits
            .map((sha) => {
              const c = data.commits.find((x) => x.sha === sha);
              return `<li>${ext(c.url, `${sha.slice(0, 7)} · ${e(c.role)}`)}</li>`;
            })
            .join("")}</ul>`
        : ""
    }<h3>review and discussion</h3>${p.feedback.length ? `<ul class="feedback-list">${p.feedback.map((f) => `<li>${ext(f.url, `@${e(f.by)} · ${f.kind}`)}<span>${f.automated ? "disclosed as ai-assisted review" : "public github discussion"}</span></li>`).join("")}</ul>` : "<p>See the original pull request for discussion.</p>"}<p class="detail-footnote">Checked ${displayDate(data.checkedAt)}. See GitHub for later updates.</p></div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  document.querySelector(".close-detail").focus();
}
function closeDetail() {
  document.querySelector("#detail-dialog").close();
}
function wireEvents() {
  document.addEventListener("click", async (event) => {
    const b = event.target.closest("button,a");
    if (!b) return;
    if (b.dataset.feature !== undefined) {
      state.feature = +b.dataset.feature;
      renderFeature();
    }
    if (b.dataset.tab) {
      changeTab(b.dataset.tab, b.dataset.tab === "commits" ? "landed" : "all");
    }
    if (b.dataset.jump) {
      changeTab(b.dataset.jump, b.dataset.filter || "all");
    }
    if (b.dataset.detail) {
      history.replaceState(null, "", `#pr-${b.dataset.detail}`);
      showDetail(+b.dataset.detail);
    }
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
      state.status = "all";
      state.page = 1;
      document.querySelector("#search").value = "";
      updateFilter();
      renderArchive();
    }
    if (b.id === "copy-record") {
      try {
        await navigator.clipboard.writeText(
          `${location.origin}${import.meta.env.BASE_URL}#pr-${b.dataset.number}`,
        );
        showToast("Record link copied");
      } catch {
        showToast("copy the link from your address bar");
      }
    }
  });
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
  const dialog = document.querySelector("#detail-dialog");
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
  dialog.addEventListener("close", () => {
    if (/^#pr-/.test(location.hash))
      history.replaceState(null, "", `${location.pathname}#archive`);
    lastFocus?.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", openHash);
  reduced.addEventListener("change", (event) => {
    if (event.matches) setMotion(false);
  });
}
init().catch((error) => {
  console.error(error);
  const status = document.querySelector("#loading-status");
  if (status)
    status.innerHTML =
      'the archive could not load. <a href="https://github.com/NousResearch/hermes-agent/pulls?q=is%3Apr+author%3AMohamadKanso">view the source on github</a> or refresh to try again.';
});
