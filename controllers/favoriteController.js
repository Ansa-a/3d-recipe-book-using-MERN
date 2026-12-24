import mongoose from "mongoose";
import { Favorite, Recipe } from "../models/index.js";
import { spoonacular } from "./recipeController.js";

export const getFavoriteIds = async (req, res) => {
    const list = await Favorite.find({ user: req.user.id });
    return res.json({ data: list.map((f) => f.recipeId) });
};

// dil dabao to save, dobara dabao to remove
export const toggleFavorite = async (req, res) => {
    const { recipeId, name } = req.body ?? {};
    if (!recipeId || !name) return res.status(400).json({ message: "Recipe is required" });
    const key = { user: req.user.id, recipeId: String(recipeId) };
    if (await Favorite.findOneAndDelete(key)) return res.json({ saved: false });
    await Favorite.create({ ...key, name });
    return res.json({ saved: true });
};

export const getFavorites = async (req, res) => {
    const ids = (await Favorite.find({ user: req.user.id })).map((f) => f.recipeId);
    const own = await Recipe.find({ _id: { $in: ids.filter((id) => mongoose.isValidObjectId(id) && id.length === 24) } }).lean();
    const onlineIds = ids.filter((id) => /^\d+$/.test(id));
    let online = [];
    let warning;
    if (onlineIds.length) {
        try {
            const details = await spoonacular("informationBulk", { ids: onlineIds.join(",") });
            online = details.map((d) => ({
                _id: d.id,
                name: d.title,
                image: d.image,
                source: d.sourceUrl,
                time: d.readyInMinutes,
                ingredients: (d.extendedIngredients ?? []).map((i) => i.original),
                steps: (d.analyzedInstructions ?? []).flatMap((part) => part.steps.map((s) => s.step)).join("\n"),
            }));
        } catch (error) {
            console.error(error.message);
            warning = "Some favorites could not load.";
        }
    }
    return res.json({ data: [...own, ...online], warning });
};