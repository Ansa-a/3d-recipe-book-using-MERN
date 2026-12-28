import express from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/pantryController.js";

const router = express.Router();

router.get("/", auth(), c.getPantry);
router.put("/", auth(), c.savePantry);

export default router;
