import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const exports = {};
const NAME_MAX = 100;

function fail(res, status, message) {
  return res.status(status).send({ message });
}

function parseListId(value) {
  if (!/^\d+$/.test(String(value ?? ""))) {
    return NaN;
  }

  return parseInt(value, 10);
}

function listNameError(name) {
  if (!name) {
    return "List name is required.";
  }

  if (name.length > NAME_MAX) {
    return "List name must be 100 characters or fewer.";
  }

  return null;
}

function readName(body) {
  return typeof body?.name === "string" ? body.name.trim() : "";
}

exports.findAll = async (req, res) => {
  try {
    const lists = await db.list.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });

    logger.debug(`Listed ${lists.length} lists for userId=${req.user.id}`);
    return res.send(lists);
  } catch (error) {
    logger.error(`List lookup failed: ${error.message}`);
    return fail(res, 500, "Could not load lists.");
  }
};

exports.create = async (req, res) => {
  const name = readName(req.body);
  const nameError = listNameError(name);

  if (nameError) {
    return fail(res, 400, nameError);
  }

  try {
    const list = await db.list.create({
      name,
      userId: req.user.id,
    });

    logger.debug(`Created list id=${list.id} for userId=${req.user.id}`);
    return res.status(201).send(list);
  } catch (error) {
    logger.error(`List create failed: ${error.message}`);
    return fail(res, 500, "Could not create list.");
  }
};

exports.update = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (Number.isNaN(listId)) {
    return fail(res, 400, "List id must be a number.");
  }

  const name = readName(req.body);
  const nameError = listNameError(name);

  if (nameError) {
    return fail(res, 400, nameError);
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return fail(res, 404, `List with id=${listId} not found.`);
    }

    await list.update({ name });
    logger.debug(`Renamed list id=${listId} for userId=${req.user.id}`);
    return res.send(list);
  } catch (error) {
    logger.error(`List update failed: ${error.message}`);
    return fail(res, 500, "Could not rename list.");
  }
};

exports.destroy = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (Number.isNaN(listId)) {
    return fail(res, 400, "List id must be a number.");
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return fail(res, 404, `List with id=${listId} not found.`);
    }

    await list.destroy();
    logger.debug(`Deleted list id=${listId} for userId=${req.user.id}`);
    return res.status(204).send();
  } catch (error) {
    logger.error(`List delete failed: ${error.message}`);
    return fail(res, 500, "Could not delete list.");
  }
};

export default exports;
