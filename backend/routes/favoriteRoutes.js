import express from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/favoriteController.js";

const router = express.Router();

router.get("/", auth(), c.getFavorites);
router.get("/ids", auth(), c.getFavoriteIds);
router.post("/", auth(), c.toggleFavorite);

export default router;