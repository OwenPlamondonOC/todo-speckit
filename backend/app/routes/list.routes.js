import { Router } from "express";
import list from "../controllers/list.controller.js";
import todo from "../controllers/todo.controller.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.get("/", [authenticate], list.findAll);
router.post("/", [authenticate], list.create);
router.get("/:listId/todos", [authenticate], todo.findAllForList);
router.post("/:listId/todos", [authenticate], todo.create);
router.put("/:listId", [authenticate], list.update);
router.delete("/:listId", [authenticate], list.destroy);

export default router;
