import { Router } from "express";
import list from "../controllers/list.controller.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.get("/", [authenticate], list.findAll);
router.post("/", [authenticate], list.create);
router.put("/:listId", [authenticate], list.update);
router.delete("/:listId", [authenticate], list.destroy);

export default router;
