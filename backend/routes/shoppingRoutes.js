import express from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/shoppingController.js";

const router = express.Router();

router.get("/", auth(), c.getItems);
router.post("/", auth(), c.addItems);
router.delete("/bought", auth(), c.clearBought); // "/:id" se pehle
router.patch("/:id", auth(), c.setBought);
router.delete("/:id", auth(), c.removeItem);

export default router;
