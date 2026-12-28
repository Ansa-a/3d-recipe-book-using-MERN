import mongoose, { model } from "mongoose";

const schema = (fields) => mongoose.Schema(fields, { timestamps: true });
const text = { type: String, required: true };

export const User = model("User", schema({ name: text, email: { ...text, unique: true }, password: text }));

export const Recipe = model("Recipe", schema({
    name: text,
    ingredients: { type: [String], validate: (list) => list.length > 0 },
    steps: text,
    time: { type: Number, required: true, min: 1 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}));

// sirf recipe ki id aur naam save hote hain
const favoriteSchema = schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipeId: text,
    name: text,
});
favoriteSchema.index({ user: 1, recipeId: 1 }, { unique: true });
export const Favorite = model("Favorite", favoriteSchema);

export const Pantry = model("Pantry", schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [String],
}));

const shoppingSchema = schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: text,
    bought: { type: Boolean, default: false },
});
shoppingSchema.index({ user: 1, name: 1 }, { unique: true });
export const ShoppingItem = model("ShoppingItem", shoppingSchema);
