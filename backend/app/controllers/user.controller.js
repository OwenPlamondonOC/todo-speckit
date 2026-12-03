import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function fail(res, status, message) {
  return res.status(status).send({ message });
}

function parseUserId(value) {
  if (!/^\d+$/.test(String(value ?? ""))) {
    return NaN;
  }

  return parseInt(value, 10);
}

function readRequired(body, key) {
  const value = body?.[key];
  return typeof value === "string" ? value.trim() : "";
}

function readOptionalPassword(body) {
  if (typeof body?.password !== "string" || !body.password.trim()) {
    return undefined;
  }

  return body.password;
}

exports.findOne = async (req, res) => {
  const userId = parseUserId(req.params.id);

  if (Number.isNaN(userId)) {
    return fail(res, 400, "User id must be a number.");
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return fail(res, 404, `User with id=${userId} not found.`);
    }

    return res.send(user);
  } catch (error) {
    logger.error(`Profile lookup failed: ${error.message}`);
    return fail(res, 500, "Could not load profile.");
  }
};

exports.update = async (req, res) => {
  const userId = parseUserId(req.params.id);

  if (Number.isNaN(userId)) {
    return fail(res, 400, "User id must be a number.");
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return fail(res, 404, `User with id=${userId} not found.`);
    }

    const fName = readRequired(req.body, "fName");
    const lName = readRequired(req.body, "lName");
    const email = readRequired(req.body, "email");
    const username = readRequired(req.body, "username").toLowerCase();
    const password = readOptionalPassword(req.body);

    if (password !== undefined && password.length < 8) {
      return fail(res, 400, "Password must be at least 8 characters.");
    }

    if (!fName) {
      return fail(res, 400, "First name is required.");
    }

    if (!lName) {
      return fail(res, 400, "Last name is required.");
    }

    if (!email) {
      return fail(res, 400, "Email is required.");
    }

    if (!EMAIL_REGEX.test(email)) {
      return fail(res, 400, "Enter a valid email address.");
    }

    if (!username) {
      return fail(res, 400, "Username is required.");
    }

    const existingUsername = await db.user.findOne({
      where: { username, id: { [Op.ne]: user.id } },
    });

    if (existingUsername) {
      return fail(res, 400, "Username is already taken.");
    }

    const existingEmail = await db.user.findOne({
      where: { email, id: { [Op.ne]: user.id } },
    });

    if (existingEmail) {
      return fail(res, 400, "Email is already registered.");
    }

    const changes = { fName, lName, email, username };

    if (password !== undefined) {
      changes.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    await user.update(changes);

    const updated = await db.user.findByPk(user.id);
    logger.debug(`Updated profile id=${user.id}`);
    return res.send(updated);
  } catch (error) {
    logger.error(`Profile update failed: ${error.message}`);
    return fail(res, 500, "Could not update profile.");
  }
};

export default exports;
