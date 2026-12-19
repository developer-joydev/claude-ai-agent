import request from "supertest";
import app from "../../src/app.js";

export function createTestClient() {
  return request(app);
}
