import { Router } from "express";
import list from "../controllers/list.controller.js";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

router.get("/", [authenticate], list.findAll);

export default router;
