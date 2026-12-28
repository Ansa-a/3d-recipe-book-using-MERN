import express from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/recipeController.js";

const router = express.Router();

router.get("/", c.suggestRecipes);
router.post("/", auth(), c.createRecipe);
router.delete("/:id", auth(), c.removeRecipe);

export default router;
