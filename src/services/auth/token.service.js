import { SignJWT, jwtVerify } from "jose";
import { env } from "../../config/env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

if (secret.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes.");
}

const JWT_ALGORITHM = "HS256";

export const generateAccessToken = async (user) => {
  return new SignJWT({
    email: user.email,
  })
    .setProtectedHeader({
      alg: JWT_ALGORITHM,
      typ: "JWT",
    })
    .setSubject(String(user._id))
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret);
};

export const verifyAccessToken = async (token) => {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: [JWT_ALGORITHM],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });

  if (!payload.sub) {
    throw new Error("Token subject is missing.");
  }

  return payload;
};
