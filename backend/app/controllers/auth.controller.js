import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const SALT_ROUNDS = 10;
const SESSION_TTL_SECONDS = 86400;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function fail(res, status, message) {
  return res.status(status).send({ message });
}

function toAuthPayload(user, token) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token,
  };
}

async function issueSession(user) {
  const existing = await db.session.findOne({
    where: {
      userId: user.id,
      token: { [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: "" }] },
      expirationDate: { [Op.gt]: new Date() },
    },
  });

  if (existing) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, {
    expiresIn: SESSION_TTL_SECONDS,
  });

  await db.session.create({
    token,
    email: user.email,
    expirationDate: new Date(Date.now() + SESSION_TTL_MS),
    userId: user.id,
  });

  return token;
}

exports.register = async (req, res) => {
  const fName = req.body.fName?.trim() || "";
  const lName = req.body.lName?.trim() || "";
  const email = req.body.email?.trim() || "";
  const username = req.body.username?.trim().toLowerCase() || "";
  const password = req.body.password || "";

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

  if (!password.trim()) {
    return fail(res, 400, "Password is required.");
  }

  if (password.length < 8) {
    return fail(res, 400, "Password must be at least 8 characters.");
  }

  try {
    const existingUsername = await db.user.findOne({ where: { username } });

    if (existingUsername) {
      return fail(res, 400, "Username is already taken.");
    }

    const existingEmail = await db.user.findOne({ where: { email } });

    if (existingEmail) {
      return fail(res, 400, "Email is already registered.");
    }

    const user = await db.user.create({
      fName,
      lName,
      email,
      username,
      password: await bcrypt.hash(password, SALT_ROUNDS),
      role: "worker",
    });

    const token = await issueSession(user);
    return res.status(201).send(toAuthPayload(user, token));
  } catch (error) {
    logger.error(`Registration failed: ${error.message}`);
    return fail(res, 400, "Registration could not be completed.");
  }
};

exports.login = async (req, res) => {
  const username = req.body.username?.trim().toLowerCase() || "";
  const password = req.body.password || "";

  if (!username) {
    return fail(res, 400, "Username is required.");
  }

  if (!password.trim()) {
    return fail(res, 400, "Password is required.");
  }

  try {
    const user = await db.user.unscoped().findOne({ where: { username } });
    const matches = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !matches) {
      return fail(res, 401, "Invalid username or password.");
    }

    const token = await issueSession(user);
    return res.status(200).send(toAuthPayload(user, token));
  } catch (error) {
    logger.error(`Login failed: ${error.message}`);
    return fail(res, 401, "Invalid username or password.");
  }
};

exports.logout = async (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  try {
    await db.session.update({ token: "" }, { where: { token, userId: req.user.id } });
    return res.status(200).send({ message: "Signed out." });
  } catch (error) {
    logger.error(`Logout failed: ${error.message}`);
    return fail(res, 500, "Sign out could not be completed.");
  }
};

export default exports;
