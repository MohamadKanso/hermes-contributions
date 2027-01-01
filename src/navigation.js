export const filterOptions = {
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
    ["open", "Open issues"],
    ["closed", "Closed issues"],
  ],
  mentions: [
    ["all", "All mentions"],
    ["teknium1", "By Teknium"],
  ],
};

export function legacyPage(hash) {
  const section = hash === "#approach" ? "method" : hash.slice(1);
  return ["work", "archive", "credits", "method"].includes(section)
    ? section + "/"
    : "";
}

export function defaultStatus(tab) {
  return tab === "commits" ? "landed" : "all";
}

export function archiveState(search) {
  const params = new URLSearchParams(search);
  const requested = params.get("tab");
  const tab = Object.hasOwn(filterOptions, requested) ? requested : "commits";
  const filter = params.get("filter");
  const status = filterOptions[tab].some(([value]) => value === filter)
    ? filter
    : defaultStatus(tab);
  const page = Number(params.get("page"));
  return {
    tab,
    status,
    query: params.get("q") || "",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function archiveSearch({ tab, status, query, page }) {
  const params = new URLSearchParams();
  if (tab !== "commits") params.set("tab", tab);
  if (status !== defaultStatus(tab)) params.set("filter", status);
  if (query) params.set("q", query);
  if (page > 1) params.set("page", page);
  return params.size ? "?" + params.toString() : "";
}
