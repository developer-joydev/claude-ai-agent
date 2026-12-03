import User from "../../models/user.model.js";
import { hashPassword, verifyPassword } from "./password.service.js";
import { generateAccessToken } from "./token.service.js";

const INVALID_CREDENTIALS = "Invalid email or password.";

const toSafeUser = (user) => {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
};

export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    const error = new Error("An account with this email already exists.");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
  });

  const accessToken = await generateAccessToken(user);

  return {
    user: toSafeUser(user),
    accessToken,
  };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+passwordHash");

  if (!user) {
    throw new Error(INVALID_CREDENTIALS);
  }

  if (user.status !== "active") {
    throw new Error(INVALID_CREDENTIALS);
  }

  const isPasswordValid = await verifyPassword(user.passwordHash, password);

  if (!isPasswordValid) {
    throw new Error(INVALID_CREDENTIALS);
  }

  const accessToken = await generateAccessToken(user);

  return {
    user: toSafeUser(user),
    accessToken,
  };
};
