import express from "express";
import dotenv from "dotenv";
dotenv.config();

import connectdb from "./config/db.js";
import authRoute from "./routes/authRoutes.js";
import recipeRoutes from "./routes/recipeRoutes.js";
import favoriteRoutes from "./routes/favoriteRoutes.js";
import { Recipe } from "./models/index.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));
app.use("/three", express.static("node_modules/three/build"));
app.use("/api/auth", authRoute);
app.use("/api/recipes", recipeRoutes);
app.use("/api/favorites", favoriteRoutes);

const startServer = async () => {
    await connectdb();
    // purane hardcoded samples database se hatao (user ki recipes rehti hain)
    await Recipe.deleteMany({ user: null });
    app.listen(process.env.PORT, () => console.log(`Open http://localhost:${process.env.PORT}`));
};

startServer();