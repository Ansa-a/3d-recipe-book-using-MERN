import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "backend/.env") });

import connectdb from "./backend/config/db.js";
import authRoute from "./backend/routes/authRoutes.js";
import recipeRoutes from "./backend/routes/recipeRoutes.js";
import favoriteRoutes from "./backend/routes/favoriteRoutes.js";
import pantryRoutes from "./backend/routes/pantryRoutes.js";
import shoppingRoutes from "./backend/routes/shoppingRoutes.js";
import { Recipe } from "./backend/models/index.js";

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "frontend")));
app.use("/three", express.static(path.join(__dirname, "backend/node_modules/three/build")));

app.use("/api/auth", authRoute);
app.use("/api/recipes", recipeRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/shopping", shoppingRoutes);

const startServer = async () => {
    try {
        await connectdb();
        // purane hardcoded samples database se hatao (user ki recipes rehti hain)
        await Recipe.deleteMany({ user: null });
        const port = process.env.PORT || 5003;
        app.listen(port, () => console.log(`Open http://localhost:${port}`));
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
};

startServer();