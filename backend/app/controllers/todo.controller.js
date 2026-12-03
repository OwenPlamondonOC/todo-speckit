import db from "../models/index.js";
import logger from "../config/logger.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
} from "../authorization/authorization.js";

const exports = {};
const TITLE_MAX = 255;

function fail(res, status, message) {
  return res.status(status).send({ message });
}

function parseId(value) {
  if (!/^\d+$/.test(String(value ?? ""))) {
    return NaN;
  }

  return parseInt(value, 10);
}

function readTitle(body) {
  return typeof body?.title === "string" ? body.title.trim() : "";
}

function titleError(title) {
  if (!title) {
    return "Todo title is required.";
  }

  if (title.length > TITLE_MAX) {
    return "Todo title must be 255 characters or fewer.";
  }

  return null;
}

const DUE_DATE_ERROR = "Due date must be a valid date in YYYY-MM-DD format.";

function isCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map((part) => Number(part));
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function readDueDate(body) {
  if (!Object.prototype.hasOwnProperty.call(body ?? {}, "dueDate")) {
    return { present: false };
  }

  if (body.dueDate === null) {
    return { present: true, value: null };
  }

  if (!isCalendarDate(body.dueDate)) {
    return { present: true, error: DUE_DATE_ERROR };
  }

  return { present: true, value: body.dueDate };
}

exports.findAllForList = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (Number.isNaN(listId)) {
    return fail(res, 400, "List id must be a number.");
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return fail(res, 404, `List with id=${listId} not found.`);
    }

    const todos = await db.todo.findAll({
      where: { listId, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });

    logger.debug(`Listed ${todos.length} todos for listId=${listId} userId=${req.user.id}`);
    return res.send(todos);
  } catch (error) {
    logger.error(`Todo lookup failed: ${error.message}`);
    return fail(res, 500, "Could not load todos.");
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (Number.isNaN(listId)) {
    return fail(res, 400, "List id must be a number.");
  }

  const title = readTitle(req.body);
  const errorMessage = titleError(title);

  if (errorMessage) {
    return fail(res, 400, errorMessage);
  }

  const dueDate = readDueDate(req.body);

  if (dueDate.error) {
    return fail(res, 400, dueDate.error);
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return fail(res, 404, `List with id=${listId} not found.`);
    }

    const todo = await db.todo.create({
      title,
      listId,
      userId: req.user.id,
      completed: false,
      dueDate: dueDate.present ? dueDate.value : null,
    });

    logger.debug(`Created todo id=${todo.id} for listId=${listId} userId=${req.user.id}`);
    return res.status(201).send(todo);
  } catch (error) {
    logger.error(`Todo create failed: ${error.message}`);
    return fail(res, 500, "Could not create todo.");
  }
};

exports.update = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (Number.isNaN(todoId)) {
    return fail(res, 400, "Todo id must be a number.");
  }

  const changes = {};

  if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "title")) {
    const title = readTitle(req.body);
    const errorMessage = titleError(title);

    if (errorMessage) {
      return fail(res, 400, errorMessage);
    }

    changes.title = title;
  }

  if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "completed")) {
    if (typeof req.body.completed !== "boolean") {
      return fail(res, 400, "Completed must be true or false.");
    }

    changes.completed = req.body.completed;
  }

  const dueDate = readDueDate(req.body);

  if (dueDate.error) {
    return fail(res, 400, dueDate.error);
  }

  if (dueDate.present) {
    changes.dueDate = dueDate.value;
  }

  if (Object.keys(changes).length === 0) {
    return fail(res, 400, "Todo title or completed status is required.");
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return fail(res, 404, `Todo with id=${todoId} not found.`);
    }

    await todo.update(changes);
    logger.debug(`Updated todo id=${todoId} for userId=${req.user.id}`);
    return res.send(todo);
  } catch (error) {
    logger.error(`Todo update failed: ${error.message}`);
    return fail(res, 500, "Could not update todo.");
  }
};

exports.destroy = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (Number.isNaN(todoId)) {
    return fail(res, 400, "Todo id must be a number.");
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return fail(res, 404, `Todo with id=${todoId} not found.`);
    }

    await todo.destroy();
    logger.debug(`Deleted todo id=${todoId} for userId=${req.user.id}`);
    return res.status(204).send();
  } catch (error) {
    logger.error(`Todo delete failed: ${error.message}`);
    return fail(res, 500, "Could not delete todo.");
  }
};

export default exports;
