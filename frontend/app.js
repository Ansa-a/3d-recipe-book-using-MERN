import { names, renderImages } from "./models.js";
import { startTable, magnetic, fly, tilt } from "./fx.js";

const $ = (id) => document.getElementById(id);
let session = JSON.parse(localStorage.getItem("recipe-session"));

const logout = () => {
    localStorage.removeItem("recipe-session");
    location.reload(); // basket bhi memory se saaf ho jati hai
};

const api = async (url, method = "GET", body, quiet = false) => {
    const res = await fetch(`/api${url}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.token}` },
        body: body && JSON.stringify(body),
        keepalive: method === "PUT", // page band ho tab bhi save ho
    });
    const result = await res.json().catch(() => ({ message: "Something went wrong" }));
    if (!res.ok) {
        if (res.status === 401 && !url.startsWith("/auth")) logout(); // token expire
        else if (!quiet) alert(result.message);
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

const tidy = (text) => text.replace(/,/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 30).trim();
// backend ke clean() jaisa
const root = (word) => word.replace(/chill(ies|is|y)$/, "chilli").replace(/oes$/, "o").replace(/ies$/, "y").replace(/([^s])s$/, "$1");
// "tomatoes" likha ho to shelf wala "tomato" use karo
const fit = (text) => {
    const name = tidy(text);
    return [...names, ...basket].find((n) => root(n) === root(name)) ?? name;
};

let loaded = false; // pantry aane se pehle save nahi karna, warna mit jayegi
let timer;
let saving = Promise.resolve();

function flush() {
    if (!timer) return saving;
    clearTimeout(timer);
    timer = null;
    const items = [...basket];
    saving = saving.then(() => api("/pantry", "PUT", { items }, true)).catch((e) => console.error(e.message));
    return saving;
}

function savePantry() {
    if (!loaded) return;
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
}

async function loadPantry() {
    try {
        const { data } = await api("/pantry", "GET", undefined, true);
        const early = basket.size; // load ke dauran jo add hua
        for (const name of data) basket.add(fit(name));
        loaded = true;
        if (early) savePantry();
        showShelf();
    } catch {
        if (session) alert("Your pantry could not load. Refresh before making changes, or they will not be saved.");
    }
}

function toggle(name, add = !basket.has(name)) {
    if (add && !basket.has(name) && basket.size >= 30) return alert("Your basket is full (30 items)");
    add ? basket.add(name) : basket.delete(name);
    showShelf();
    savePantry();
}

function showShelf() {
    const q = tidy($("search").value);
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
    if (q && !names.includes(q)) {
        const name = fit(q);
        const extra = make("button", `Add '${name}'`, $("shelf"));
        extra.className = "item";
        extra.onclick = () => {
            $("search").value = "";
            toggle(name, true);
        };
    }
    $("chips").replaceChildren();
    for (const name of basket) {
        const thing = make("button", "", $("chips"));
        thing.className = "inside";
        thing.title = `Remove ${name}`;
        if (images[name]) make("img", "", thing).src = images[name];
        else make("b", "🥣", thing).className = "emoji";
        make("span", name, thing);
        thing.onclick = () => toggle(name, false);
    }
}

async function showRecipes() {
    if (!basket.size) return alert("Add at least one ingredient to your basket");
    const strict = $("strict").checked;
    const { data, warning } = await api(`/recipes?have=${encodeURIComponent([...basket].join(","))}&strict=${strict ? 1 : 0}`);
    const heading = strict && data[0]?.missing.length
        ? "Nothing uses only your items yet. These are the closest:"
        : `${data.length} matching recipes`;
    await drawCards(data, heading, warning);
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
        if (r.missing?.length) {
            const add = make("button", "Add missing to list", card);
            add.onclick = async () => {
                await api("/shopping", "POST", { names: r.missing });
                add.textContent = "Added ✓";
            };
        }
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

async function showShopping() {
    const { data } = await api("/shopping");
    $("count").textContent = data.length ? "Shopping list" : "Your shopping list is empty";
    $("results").replaceChildren();
    if (!data.length) return;
    const card = make("div", "", $("results"));
    card.className = "card";
    for (const item of data) {
        const row = make("div", "", card);
        row.className = item.bought ? "row bought" : "row";
        const label = make("label", "", row);
        const box = make("input", "", label);
        box.type = "checkbox";
        box.checked = item.bought;
        make("span", item.name, label);
        box.onchange = async () => {
            try {
                await api(`/shopping/${item._id}`, "PATCH", { bought: box.checked });
            } catch {
                box.checked = !box.checked;
                return;
            }
            row.classList.toggle("bought", box.checked);
            if (box.checked) toggle(fit(item.name), true); // pantry mein bhi
        };
        make("button", "Remove", row).onclick = async () => {
            await api(`/shopping/${item._id}`, "DELETE");
            showShopping();
        };
    }
    make("button", "Clear bought", card).onclick = async () => {
        await api("/shopping/bought", "DELETE");
        showShopping();
    };
    $("count").scrollIntoView({ behavior: "smooth" });
}

// login ke baghair app nahi dikhegi
function load() {
    $("auth").hidden = !!session;
    $("app").hidden = !session;
    $("table").hidden = !!session;
    if (!session) startTable($("table"));
    showShelf();
    if (session) loadPantry();
}

$("search").oninput = showShelf;
$("show").onclick = showRecipes;
$("favorites").onclick = showFavorites;
$("shopping").onclick = showShopping;
window.addEventListener("pagehide", flush);
$("clear").onclick = () => {
    basket.clear();
    showShelf();
    savePantry();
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

$("logout").onclick = async () => {
    await flush(); // aakhri change save ho jaye
    logout();
};

load();