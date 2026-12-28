import mongoose from "mongoose";
import { ShoppingItem } from "../models/index.js";
import { unique } from "./pantryController.js";

// har query mein user bhi, taake koi doosre ki item na chhede
const mine = (req) => ({ _id: req.params.id, user: req.user.id });
const missing = (res) => res.status(404).json({ message: "Item not found" });

export const getItems = async (req, res) =>
    res.json({ data: await ShoppingItem.find({ user: req.user.id }).sort({ createdAt: 1 }) });

export const addItems = async (req, res) => {
    const { names } = req.body ?? {};
    if (!Array.isArray(names) || !names.every((n) => typeof n === "string")) {
        return res.status(400).json({ message: "Names must be a list" });
    }
    const list = unique(names.slice(0, 50), 60);
    if (list.length) {
        await ShoppingItem.bulkWrite(list.map((name) => ({
            updateOne: {
                filter: { user: req.user.id, name },
                update: { $setOnInsert: { user: req.user.id, name } },
                upsert: true,
            },
        })));
    }
    return res.json({ message: "Added" });
};

export const setBought = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return missing(res);
    const item = await ShoppingItem.findOneAndUpdate(mine(req), { bought: req.body?.bought === true }, { returnDocument: "after" });
    return item ? res.json({ data: item }) : missing(res);
};

export const removeItem = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return missing(res);
    const item = await ShoppingItem.findOneAndDelete(mine(req));
    return item ? res.json({ message: "Deleted" }) : missing(res);
};

export const clearBought = async (req, res) => {
    await ShoppingItem.deleteMany({ user: req.user.id, bought: true });
    return res.json({ message: "Cleared" });
};
