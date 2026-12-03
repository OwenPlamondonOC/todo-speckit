import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";

const unauthorized = (res, message) => res.status(401).send({ message });

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token) {
    return unauthorized(res, "Unauthorized! No token provided.");
  }

  try {
    const session = await db.session.findOne({
      where: {
        token,
        expirationDate: { [Op.gte]: new Date() },
      },
      include: [{ model: db.user }],
    });

    if (!session?.user) {
      return unauthorized(res, "Unauthorized! Session expired or invalid.");
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
    };

    return next();
  } catch (error) {
    logger.error(`Authentication failed: ${error.message}`);
    return unauthorized(res, "Unauthorized! Session expired or invalid.");
  }
}

export async function getAccessibleListOrNull(req, listId) {
  const row = await db.list.findOne({
    where: { id: listId, userId: req.user.id },
  });

  return row ?? null;
}

export async function getAccessibleTodoOrNull(req, todoId) {
  const row = await db.todo.findOne({
    where: { id: todoId, userId: req.user.id },
  });

  return row ?? null;
}

export async function getAccessibleUserOrNull(req, userId) {
  const id = Number(userId);

  if (!Number.isInteger(id) || id !== req.user.id) {
    return null;
  }

  const row = await db.user.findByPk(id);
  return row ?? null;
}
