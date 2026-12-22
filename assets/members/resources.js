// Resources: Alison's posts and outside work (the site's index, members/resources.json: titles, Alison's summary lines and
// links; the full text stays on Substack) and the member library (Firestore library/, files in Storage, members only).
import { esc, fmtDate, render } from "./md.js?v=c0a6a14a05";
import * as chat from "./chat.js?v=c0a6a14a05";

const SHELVES = {
  posts: { title: "posts", pick: (i) => i.type === "essay" }, weekly: { title: "weekly", pick: (i) => i.type === "weekly" },
  talks: { title: "talks", pick: (i) => i.type === "conversation" || i.type === "talk" }, elsewhere: { title: "elsewhere", pick: (i) => ["by", "listed", "book"].includes(i.type) },
  library: { title: "library" },
};
let index = null;
const items = (ctx) => index ||= fetch(ctx.SITE + "members/resources.json").then((r) => r.json()).then((j) => j.items);
async function library(ctx) {
  const { F, db } = ctx, s = await F.getDocs(F.collection(db, "library"));
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}
const shelfOf = (it) => Object.keys(SHELVES).find((k) => SHELVES[k].pick && SHELVES[k].pick(it)) || "posts";

export async function shelf(ctx, main, key) {
  const T = ctx.T, S = SHELVES[key] || SHELVES.posts, head = `<p class="eyebrow">${esc(T.resources)}</p><h1>${esc(T[S.title])}</h1>`;
  main.innerHTML = head + `<p class="m-muted">…</p>`;
  const list = S.pick ? (await items(ctx)).filter(S.pick) : await library(ctx);
  const tags = [...new Set(list.flatMap((i) => i.tags || []))].sort((a, b) => a.localeCompare(b));
  main.innerHTML = head + (list.length ? `<div class="m-tools"><label class="visually-hidden" for="m-find">${esc(T.search)}</label><input id="m-find" type="search" placeholder="${esc(T.search)}">
      ${tags.length ? `<label class="visually-hidden" for="m-tag">${esc(T.allTopics)}</label><select id="m-tag"><option value="">${esc(T.allTopics)}</option>${tags.map((t) => `<option>${esc(t)}</option>`).join("")}</select>` : ""}</div>
      <p class="m-count" id="m-count" aria-live="polite"></p><ul class="m-grid" id="m-list"></ul>` : `<p class="m-empty">${esc(S.pick ? T.none : T.noneLbi)}</p>`);
  if (!list.length) return;
  const find = main.querySelector("#m-find"), tagEl = main.querySelector("#m-tag");
  const draw = () => {
    const q = find.value.toLowerCase(), tag = tagEl?.value || "";
    const shown = list.filter((i) => (!q || (i.title + " " + (i.summary || "")).toLowerCase().includes(q)) && (!tag || (i.tags || []).includes(tag)));
    main.querySelector("#m-count").textContent = shown.length ? `${shown.length} ${T.items}` : T.noMatch;
    main.querySelector("#m-list").innerHTML = shown.map((i) => `<li><a href="${i.path ? "#/read" + i.path : "#/read/library/" + encodeURIComponent(i.id)}"><div class="txt"><h2>${esc(i.title)}</h2>${i.date ? `<time>${fmtDate(i.date)}</time>` : ""}${i.summary ? `<small>${esc(i.summary)}</small>` : ""}</div></a></li>`).join("");
  };
  find.addEventListener("input", draw); tagEl?.addEventListener("change", draw); draw();
}

export async function read(ctx, main, path) {
  const T = ctx.T;
  if (path.startsWith("/library/")) return readLibrary(ctx, main, decodeURIComponent(path.slice(9)));
  const it = (await items(ctx)).find((i) => i.path === path);
  if (!it) return ctx.go("#/resources/posts");
  const k = shelfOf(it), post = path.startsWith("/posts/");
  main.innerHTML = `<a class="m-back" href="#/resources/${k}">← ${esc(T[SHELVES[k].title])}</a><article class="m-read"><h1>${esc(it.title)}</h1>
    <div class="meta"><span>${esc(it.label)}</span>${it.date ? `<time>${fmtDate(it.date)}</time>` : ""}${it.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
    ${it.summary ? `<p class="lede">${esc(it.summary)}</p>` : ""}<p class="m-muted">${esc(it.paid ? T.paidNote : post ? T.summaryNote : "")}</p>
    <div class="m-read-actions"><a class="btn btn-primary" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(post ? T.readOn : T.openIt)}</a>${post && !it.paid ? `<button class="btn btn-ghost" type="button" id="m-ask-about">${esc(T.askAbout)}</button>` : ""}</div></article>`;
  main.querySelector("#m-ask-about")?.addEventListener("click", () => chat.prefill(T.askAboutPrefix.replace("{title}", it.title)));
}

async function readLibrary(ctx, main, id) {
  const T = ctx.T, { F, db } = ctx, s = await F.getDoc(F.doc(db, "library", id));
  if (!s.exists()) { main.innerHTML = `<p class="status err">${esc(T.loadFailedItem)}</p>`; return; }
  const d = s.data();
  main.innerHTML = `<a class="m-back" href="#/resources/library">← ${esc(T.library)}</a>
    <article class="m-read"><h1>${esc(d.title)}</h1><div class="meta">${d.date ? `<time>${fmtDate(d.date)}</time>` : ""}</div>
    <div class="m-read-actions"><button class="btn btn-primary" type="button" id="m-ask-about">${esc(T.askAbout)}</button>${d.file ? `<button class="btn btn-ghost" type="button" id="m-dl">${esc(T.download)}</button>` : ""}</div>
    ${d.summary ? `<p class="lede">${esc(d.summary)}</p>` : ""}<div class="prose">${d.md ? render(d.md) : ""}</div></article>`;
  main.querySelector("#m-ask-about").addEventListener("click", () => chat.prefill(T.askAboutPrefix.replace("{title}", d.title)));
  main.querySelector("#m-dl")?.addEventListener("click", async () => {
    const S = await import(ctx.SDK + "firebase-storage.js");
    window.open(await S.getDownloadURL(S.ref(S.getStorage(ctx.app), d.file)), "_blank", "noopener");
  });
}
