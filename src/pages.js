import { escapeHtml as e, displayDate, diffHtml } from "./lib.js";
import { arrow, outArrow, ext, hermesRepo, ghPR, home } from "./links.js";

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

function feature(data, index) {
  const [id, , title, before, after] = cases[index],
    p = data.prs.find((p) => p.number === id),
    f = data.features.find((v) => v.id === id),
    l = p.landed;
  return `<article id="case-${id}" role="tabpanel" aria-labelledby="feature-tab-${index}" ${index ? "hidden" : ""}><div class="entry-meta"><span>${l.direct ? "Merged directly" : l.kind === "authored" ? "Authored" : "Co-authored"}</span><span>${displayDate(l.date)}</span></div>
 <h2>${title}</h2><p>${before}</p><p>${after}</p>
 <div class="actions"><a href="#pr-${id}" class="button">View record ${arrow}</a>${ext(l.url, "Merged fix #" + l.via)}</div>
 <details><summary>Code changes</summary><div class="lineage">${p.issues.length ? ext(hermesRepo + "/issues/" + p.issues[0], "Issue #" + p.issues[0]) : ""}${ext(p.url, "Proposal #" + id)}${ext(f.snippet.url, "Commit " + f.sha.slice(0, 7))}</div>
 <div class="code-panel"><div class="code-heading">${e(f.snippet.path)}</div><pre tabindex="0" aria-label="Merged code excerpt"><code>${diffHtml(f.snippet.text)}</code></pre></div></details></article>`;
}
function overview({ base, data, diagram }) {
  const m = data.metrics,
    total = m.authoredMain + m.coauthoredMain;
  const topics = new Map(
    data.integrations.map((row) => [row.original, row.title]),
  );
  const map = diagram.replace(
    /data-record="(\d+)"/g,
    (attribute, number) =>
      `${attribute} data-topic="${e(topics.get(+number))}"`,
  );
  return ` <section class="hero" aria-labelledby="name">
  <p class="eyebrow">Mohamad Kanso <span>/</span> Open-source contributions</p>
  <h1 id="name"><img src="${base}hermes.svg" width="56" height="56" alt="">Hermes Agent</h1>
  <div class="flow rule">
   <div class="diagram">${map}</div>
   <a class="total" href="${base}archive/"><strong>${total}</strong><span>commits on main</span></a>
  </div>
  <div class="key rule">
   <a class="key-author" data-scope="author" href="${base}archive/?filter=author"><i></i>${m.authoredMain} authored</a><a data-scope="coauthor" href="${base}archive/?filter=coauthor"><i></i>${m.coauthoredMain} co-authored</a>
   <span id="map-caption">${m.landed} proposals</span>
   <button id="motion-toggle"></button>
  </div>
  <div class="intro">
   <p>Contributed fixes to how Nous Research’s AI agent remembers conversations, handles interruptions and manages access across profiles.</p>
   <div class="actions"><a class="button" href="${base}work/">Explore fixes ${arrow}</a><a class="button subtle" href="${base}archive/?tab=prs&amp;filter=landed">View ${m.landed} proposals</a></div>
  </div>
 </section>
`;
}

function work({ data, base }) {
  return `<section id="work">
 <div class="section-top"><h1>Selected work</h1><a class="text-link" href="${base}archive/?tab=prs">All pull requests ${arrow}</a></div>
 <div class="work-grid rule">
  <div class="topics" role="tablist" aria-label="Selected contributions">${cases.map(([id, label], i) => `<button id="feature-tab-${i}" data-feature="${i}" role="tab" aria-controls="case-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}${arrow}</button>`).join("")}</div>
  <div id="feature-panel">${cases.map((_, i) => feature(data, i)).join("")}</div>
 </div>
 </section>`;
}

function archive({ base }) {
  return `<section class="archive" id="archive">
  <div class="section-top"><h1>Archive</h1><a class="text-link" download="hermes-contributions.json" href="${base}data/contributions.json?v=20270101">Download JSON <span aria-hidden="true">↓</span></a></div>
  <noscript>JavaScript is needed to filter the archive. ${ext(hermesRepo + "/pulls?q=is%3Apr+author%3AMohamadKanso", "View pull requests on GitHub")}</noscript>
  <div id="archive-browser" aria-busy="true" inert>
  <div class="archive-tabs rule" role="tablist" aria-label="Archive type">
   ${[
     ["commits", "Commits"],
     ["prs", "Pull requests"],
     ["issues", "Issues"],
     ["mentions", "Mentions"],
   ]
     .map(
       ([id, label]) =>
         `<button role="tab" id="archive-tab-${id}" data-tab="${id}" aria-selected="${id === "commits"}" aria-controls="archive-panel">${label}</button>`,
     )
     .join("")}
  </div>
  <div class="archive-controls"><label class="search-wrap"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/></svg><span class="sr-only">Search the archive</span><input id="search" type="search" placeholder="Search by topic or reference" autocomplete="off"></label><select id="status-filter" aria-label="Filter results"><option>Credited on main</option></select></div>
  <p class="archive-explainer" id="archive-explainer" role="status">Loading the archive…</p>
  <div id="archive-panel" role="tabpanel" aria-labelledby="archive-tab-commits"><div id="archive-table"></div></div>
  <div class="pagination"><p id="result-count" aria-live="polite"></p><div><button id="prev-page" disabled aria-label="Previous archive page">${arrow}</button><span id="page-label"></span><button id="next-page" disabled aria-label="Next archive page">${arrow}</button></div></div>

  </div>
 </section>`;
}

function credits({ data, base }) {
  return `<section id="credits">
  <div class="section-top"><h1>Credits</h1><a class="text-link" href="${base}archive/?tab=mentions">All mentions ${arrow}</a></div>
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
 </section>`;
}

function method({ data, base }) {
  const m = data.metrics,
    total = m.authoredMain + m.coauthoredMain;
  return `<section id="method">
  <div class="section-top"><h1>How the count works</h1><span class="overline">Checked ${displayDate(data.checkedAt)}</span></div>
  <div class="method rule">
   <article><h2>${total} commits</h2><p>Each commit on the main branch counts once. GitHub credits Mohamad Kanso as author on ${m.authoredMain} commits and co-author on ${m.coauthoredMain}.</p><a class="text-link" href="${base}archive/">View commits ${arrow}</a></article>
   <article><h2>${m.landed} proposals</h2><p>Maintainers merged <a href="#pr-119085">one proposal directly</a> and integrated work from ${m.landed - 1} others through separate pull requests. A proposal can lead to several commits.</p><a class="text-link" href="${base}archive/?tab=prs&amp;filter=landed">View credited proposals ${arrow}</a></article>
   <article><h2>${m.prs} pull requests</h2><p>Of ${m.prs} submissions, ${m.openPRs} were open on ${displayDate(data.checkedAt)}. Two additional fixes <a href="${ghPR(126179)}">credited in a review</a> are excluded from the commit count.</p><a class="text-link" href="${base}archive/?tab=prs">View all submissions ${arrow}</a></article>
  </div>
 </section>`;
}

export const pages = [
  {
    label: "Overview",
    path: "",
    render: overview,
    description:
      "37 commits on the main branch of Hermes Agent. Explore 23 authored and 14 co-authored commits across 29 proposals.",
  },
  {
    label: "Work",
    path: "work/",
    render: work,
    description:
      "Six fixes to Hermes Agent, from preserving conversation history to keeping access rules separate. See the code and the merged changes.",
  },
  {
    label: "Archive",
    path: "archive/",
    render: archive,
    description:
      "Search Mohamad Kanso’s Hermes Agent commits, pull requests, related issues and maintainer mentions.",
  },
  {
    label: "Credits",
    path: "credits/",
    render: credits,
    description:
      "Read Hermes Agent maintainer reviews and follow each credit to the original proposal and its integration.",
  },
  {
    label: "Method",
    path: "method/",
    render: method,
    description:
      "How 100 submissions led to 29 credited proposals and 37 distinct commits on the main branch of Hermes Agent.",
  },
];

export function renderPage(template, page, context) {
  const { base } = context;
  const canonical = new URL(base + page.path, home).href;
  const title =
    (page.path
      ? page.label + " · Hermes Agent"
      : "Hermes Agent contributions") + " · Mohamad Kanso";
  const meta = `<title>${title}</title>
 <meta name="description" content="${e(page.description)}">
 <link rel="canonical" href="${canonical}">
 <meta property="og:title" content="${title}">
 <meta property="og:description" content="${e(page.description)}">
 <meta property="og:type" content="website">
 <meta property="og:url" content="${canonical}">`;
  const mark = `<a class="mark" href="${home}" aria-label="Mohamad Kanso portfolio"><svg width="49" height="25" viewBox="0 0 49 25" aria-hidden="true"><path fill="currentColor" d="M0 23 5 2h4.3l4.2 13.1L24 2h4.4l-5 21h-4.5L22 10 12 22 7.7 9 4.4 23zm25.5 0 5-21h4.2l-2.1 8.7L43.5 2H49L36.8 12.2l8.4 10.8h-5.6l-8-10.2L29.7 23z"/></svg></a>`;
  const navigation = pages
    .map(
      (item) =>
        `<a href="${base}${item.path}"${item === page ? ' aria-current="page"' : ""}>${item.label}</a>`,
    )
    .join("");
  const body = `<header class="frame">
  ${mark}
  <nav aria-label="Main navigation">${navigation}</nav>
  <div class="ends"><a class="portfolio" href="${home}">Portfolio ${outArrow}</a>${ext(hermesRepo, "GitHub", "button")}</div>
 </header>
 <main class="frame" id="main" tabindex="-1" data-page="${page.label.toLowerCase()}">
  ${page.path ? `<a class="back text-link" href="${base}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>Back to Hermes Agent</a>` : ""}
  ${page.render(context)}
 </main>
 <footer class="frame">${mark}<span>Mohamad Kanso · Independent contributor</span><a href="#top">Back to top ↑</a></footer>`;
  return template
    .replace("<!-- page-meta -->", () => meta)
    .replace("<!-- page-content -->", () => body);
}
