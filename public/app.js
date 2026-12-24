import { names, renderImages } from "./models.js";
import { startTable, magnetic, fly, tilt } from "./fx.js";

const $ = (id) => document.getElementById(id);
let session = JSON.parse(localStorage.getItem("recipe-session"));

const api = async (url, method = "GET", body) => {
    const res = await fetch(`/api${url}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.token}` },
        body: body && JSON.stringify(body),
    });
    const result = await res.json();
    if (!res.ok) {
        alert(result.message);
        throw new Error(result.message);
    }
    return result;
};

// element banao (textContent safe hai)
const make = (tag, text, parent) => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
};

const images = renderImages();
magnetic();
const basket = new Set();

function toggle(name, add = !basket.has(name)) {
    add ? basket.add(name) : basket.delete(name);
    showShelf();
}

function showShelf() {
    const q = $("search").value.toLowerCase();
    $("shelf").replaceChildren();
    for (const name of names.filter((n) => n.includes(q))) {
        const item = make("button", "", $("shelf"));
        item.className = basket.has(name) ? "item picked" : "item";
        make("img", "", item).src = images[name];
        make("span", name, item);
        item.draggable = true;
        item.ondragstart = (e) => e.dataTransfer.setData("text", name);
        item.onclick = () => {
            if (!basket.has(name)) fly(images[name], item, $("basket"));
            toggle(name);
        };
    }
    $("chips").replaceChildren();
    for (const name of basket) {
        const thing = make("button", "", $("chips"));
        thing.className = "inside";
        thing.title = `Remove ${name}`;
        make("img", "", thing).src = images[name];
        make("span", name, thing);
        thing.onclick = () => toggle(name, false);
    }
}

async function showRecipes() {
    if (!basket.size) return alert("Add at least one ingredient to your basket");
    const { data, warning } = await api(`/recipes?have=${encodeURIComponent([...basket].join(","))}`);
    await drawCards(data, `${data.length} matching recipes`, warning);
}

async function showFavorites() {
    const { data, warning } = await api("/favorites");
    await drawCards(data, data.length ? "My favorites" : "No favorites yet", warning);
}

async function drawCards(data, heading, warning) {
    const saved = new Set((await api("/favorites/ids")).data);
    if (warning) alert(warning);
    $("count").textContent = heading;
    $("results").replaceChildren();
    for (const r of data) {
        const card = make("div", "", $("results"));
        card.className = "card";
        tilt(card);
        const art = make("img", "", card);
        art.className = "art";
        const main = r.ingredients.find((i) => images[i]);
        if (r.image || main) art.src = r.image || images[main];
        make("h3", r.name, card);
        make("b", `⏱ ${r.time ?? "?"} min${r.match === undefined ? "" : ` · ${r.match}% match`} `, card);
        const heart = make("button", saved.has(String(r._id)) ? "❤ Saved" : "♡ Favorite", card);
        heart.onclick = async () => {
            const result = await api("/favorites", "POST", { recipeId: r._id, name: r.name });
            heart.textContent = result.saved ? "❤ Saved" : "♡ Favorite";
        };
        if (r.missing) make("p", r.missing.length ? `Missing: ${r.missing.join(", ")}` : "You have everything!", card);
        make("p", `Ingredients: ${r.ingredients.join(", ")}`, card);
        const details = make("details", "", card);
        make("summary", `Show steps (${r.steps.split("\n").filter(Boolean).length})`, details);
        if (r.source) {
            const link = make("a", "Original recipe", card);
            link.href = r.source;
            link.target = "_blank";
        }
        const list = make("ol", "", details);
        list.className = "steps";
        for (const step of r.steps.split("\n").filter(Boolean)) make("li", step, list);
        if (r.user === session.userId) {
            make("button", "Delete", card).onclick = async () => {
                await api(`/recipes/${r._id}`, "DELETE");
                showRecipes();
            };
        }
    }
    $("count").scrollIntoView({ behavior: "smooth" });
}

// login ke baghair app nahi dikhegi
function load() {
    $("auth").hidden = !!session;
    $("app").hidden = !session;
    $("table").hidden = !!session;
    if (!session) startTable($("table"));
    showShelf();
}

$("search").oninput = showShelf;
$("show").onclick = showRecipes;
$("favorites").onclick = showFavorites;
$("clear").onclick = () => {
    basket.clear();
    showShelf();
};
$("basket").ondragover = (e) => {
    e.preventDefault();
    $("basket").classList.add("over");
};
$("basket").ondragleave = () => $("basket").classList.remove("over");
$("basket").ondrop = (e) => {
    e.preventDefault();
    $("basket").classList.remove("over");
    const name = e.dataTransfer.getData("text");
    if (names.includes(name)) toggle(name, true);
};

const data = (form) => Object.fromEntries(new FormData(form));

$("auth").onsubmit = async (e) => {
    e.preventDefault();
    session = await api(`/auth/${e.submitter.value}`, "POST", data(e.target));
    session.userId = JSON.parse(atob(session.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).id;
    localStorage.setItem("recipe-session", JSON.stringify(session));
    load();
};

$("add").onsubmit = async (e) => {
    e.preventDefault();
    await api("/recipes", "POST", data(e.target));
    e.target.reset();
    alert("Recipe saved!");
};

$("logout").onclick = () => {
    localStorage.removeItem("recipe-session");
    location.reload();
};
load();