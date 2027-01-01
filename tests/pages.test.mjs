import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pages, renderPage } from "../src/pages.js";
import { archiveState, archiveSearch, legacyPage } from "../src/navigation.js";

const read = (name) =>
  readFileSync(new URL("../" + name, import.meta.url), "utf8");
const template = read("index.html");
const context = {
  base: "/hermes-contributions/",
  data: JSON.parse(read("public/data/contributions.json")),
  diagram: read("src/contributions.svg"),
};

test("each section has its own document, heading, active link and canonical URL", () => {
  assert.deepEqual(
    pages.map((page) => page.path),
    ["", "work/", "archive/", "credits/", "method/"],
  );
  const titles = new Set();
  for (const page of pages) {
    const html = renderPage(template, page, context);
    const url = context.base + page.path;
    assert.equal(html.match(/<section\b/g)?.length, 1);
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.equal(html.match(/aria-current="page"/g)?.length, 1);
    assert.ok(html.includes(`href="${url}" aria-current="page"`));
    assert.ok(
      html.includes(
        `<link rel="canonical" href="https://mohamadkanso.github.io${url}">`,
      ),
    );
    assert.equal(html.includes('class="hero"'), page.path === "");
    for (const sub of pages.slice(1)) {
      assert.equal(
        html.includes(`id="${sub.path.slice(0, -1)}"`),
        page === sub,
      );
    }
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
  }
  assert.equal(titles.size, pages.length);
});

test("all diagram links open known proposals and all six case studies have code", () => {
  const overview = renderPage(template, pages[0], context);
  const records = [
    ...overview.matchAll(
      /data-record="(\d+)" data-topic="([^"]+)" href="#pr-(\d+)"/g,
    ),
  ];
  assert.equal(records.length, 37);
  for (const [, id, topic, ref] of records) {
    assert.equal(id, ref);
    assert.ok(context.data.prs.some((pr) => pr.number === Number(id)));
    assert.notEqual(topic, "undefined");
  }
  const work = renderPage(template, pages[1], context);
  assert.equal(work.match(/<pre\b/g)?.length, 6);
  assert.equal(work.match(/role="tabpanel"/g)?.length, 6);
});

test("old page bookmarks resolve without swallowing individual records", () => {
  for (const id of ["work", "credits", "archive", "method"])
    assert.equal(legacyPage("#" + id), id + "/");
  assert.equal(legacyPage("#approach"), "method/");
  assert.equal(legacyPage("#pr-119085"), "");
  assert.equal(legacyPage("#top"), "");
});

test("shareable archive URLs preserve filters, queries and pagination", () => {
  const defaults = { tab: "commits", status: "landed", query: "", page: 1 };
  for (const state of [
    defaults,
    { ...defaults, status: "coauthor", page: 2 },
    { ...defaults, tab: "prs", query: "#131651" },
    { ...defaults, tab: "issues", status: "open", query: "gateway & memory" },
    { ...defaults, tab: "mentions", status: "teknium1" },
  ])
    assert.deepEqual(archiveState(archiveSearch(state)), state);
  assert.deepEqual(
    archiveState("?tab=constructor&filter=no&page=-2"),
    defaults,
  );
  assert.equal(archiveSearch(defaults), "");
});
