import User from "../../src/models/user.model.js";
import { hashPassword } from "../../src/services/auth/password.service.js";
import { generateAccessToken } from "../../src/services/auth/token.service.js";

export async function createTestUser({
  name = "Test User",
  email = `test-${Date.now()}-${Math.random()}@example.com`,
  password = "TestPassword123!",
} = {}) {
  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email,
    passwordHash,
  });

  const token = await generateAccessToken(user);

  return {
    user,
    token,
  };
}

export function authHeader(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}
