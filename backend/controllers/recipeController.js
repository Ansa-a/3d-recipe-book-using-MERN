import { Recipe } from "../models/index.js";

const basics = ["salt", "water", "oil"]; // ye har ghar mein hote hain

// "Tomatoes" aur "tomato" ko ek jaisa samjho
export const clean = (word) =>
    String(word).trim().toLowerCase().replace(/chill(ies|is|y)$/, "chilli").replace(/oes$/, "o").replace(/ies$/, "y").replace(/([^s])s$/, "$1");

const toList = (value) => [...new Set(String(value ?? "").split(",").map(clean).filter(Boolean))];

export const spoonacular = async (path, params) => {
    const query = new URLSearchParams({ ...params, apiKey: process.env.SPOONACULAR_KEY });
    const res = await fetch(`https://api.spoonacular.com/recipes/${path}?${query}`);
    if (!res.ok) throw new Error(`Recipe API error ${res.status}`);
    return res.json();
};

// internet se recipes: pehle ingredients se dhoondo, phir details lao
const onlineRecipes = async (have, strict) => {
    let found = await spoonacular("findByIngredients", {
        ingredients: have.join(","), number: strict ? 30 : 6, ranking: 2, ignorePantry: true,
    });
        if (strict) found = found.sort((a, b) => a.missedIngredientCount - b.missedIngredientCount).slice(0, 6);
    if (!found.length) return [];
    const details = await spoonacular("informationBulk", { ids: found.map((f) => f.id).join(",") });
    return found.map((f) => {
        const info = details.find((d) => d.id === f.id) ?? {};
        const total = f.usedIngredientCount + f.missedIngredientCount;
        return {
            _id: f.id,
            name: f.title,
            image: f.image,
            source: info.sourceUrl,
            time: info.readyInMinutes,
            ingredients: (info.extendedIngredients ?? []).map((i) => i.original),
            missing: f.missedIngredients.map((i) => i.name),
            match: total ? Math.round((f.usedIngredientCount / total) * 100) : 0,
            steps: (info.analyzedInstructions ?? []).flatMap((part) => part.steps.map((s) => s.step)).join("\n"),
        };
    });
};

// users ki apni recipes (MongoDB se)
const savedRecipes = async (have) => {
    const recipes = await Recipe.find().lean();
    return recipes.map((r) => {
        const needed = r.ingredients.filter((i) => !basics.includes(i));
        const missing = needed.filter((i) => !have.includes(i));
        const match = needed.length ? Math.round(((needed.length - missing.length) / needed.length) * 100) : 100;
        return { ...r, missing, match };
    }).filter((r) => r.match > 0);
};

export const suggestRecipes = async (req, res) => {
    const have = String(req.query.have ?? "").split(",").map((i) => i.trim().toLowerCase()).filter(Boolean);
    if (!have.length) return res.json({ data: [] });
        const strict = req.query.strict === "1";
    let saved = await savedRecipes(have.map(clean));
    let online = [];
    let warning;
    try {
        online = await onlineRecipes(have,strict);
    } catch (error) {
        console.error(error.message);
        warning = "Online recipes could not load. Check your API key or daily limit.";
    }
        let data = [...saved, ...online].sort((a, b) => b.match - a.match);
    if (strict) {
        const ready = data.filter((r) => !r.missing.length);
        data = ready.length ? ready : data.sort((a, b) => a.missing.length - b.missing.length).slice(0, 6);
    }
    return res.json({ data, warning });
    console.error(error.cause ?? error)
};

export const createRecipe = async (req, res) => {
    try {
        const { name, ingredients, steps, time } = req.body;
        const recipe = await Recipe.create({ name, steps, time, ingredients: toList(ingredients), user: req.user.id });
        return res.status(201).json({ data: recipe });
    } catch (error) {
        return res.status(400).json({ message: "Name, ingredients, time and steps are required" });
    }
};

export const removeRecipe = async (req, res) => {
    const recipe = await Recipe.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!recipe) return res.status(404).json({ message: "You can only delete your own recipes" });
    return res.json({ message: "Deleted" });
};