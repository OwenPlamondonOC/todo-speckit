import { Router } from "express";
import user from "../controllers/user.controller.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.get("/:id", [authenticate], user.findOne);
router.put("/:id", [authenticate], user.update);

export default router;
