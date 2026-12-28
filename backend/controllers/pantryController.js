import { Pantry } from "../models/index.js";
import { clean } from "./recipeController.js";

// naam saaf karo: comma nahi, faltu spaces nahi, lambai limited
export const tidy = (value, max = 30) =>
    String(value).replace(/,/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, max).trim();

// clean() sirf duplicate pakadne ke liye, warna "hummus" "hummu" save hota
export const unique = (list, max) =>
    [...new Map(list.map((v) => tidy(v, max)).filter(Boolean).map((v) => [clean(v), v])).values()];

export const getPantry = async (req, res) => {
    const pantry = await Pantry.findOne({ user: req.user.id });
    return res.json({ data: pantry?.items ?? [] });
};

export const savePantry = async (req, res) => {
    const { items } = req.body ?? {};
    if (!Array.isArray(items) || !items.every((i) => typeof i === "string")) {
        return res.status(400).json({ message: "Items must be a list of names" });
    }
    const list = unique(items).slice(0, 30);
    await Pantry.updateOne({ user: req.user.id }, { items: list }, { upsert: true });
    return res.json({ data: list });
};
