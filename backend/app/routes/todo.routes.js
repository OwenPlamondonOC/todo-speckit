import { Router } from "express";
import todo from "../controllers/todo.controller.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.put("/:id", [authenticate], todo.update);
router.delete("/:id", [authenticate], todo.destroy);

export default router;
