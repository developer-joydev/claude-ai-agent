import assert from "node:assert/strict";
import test from "node:test";

import { calculatorTool } from "../../../src/tools/calculator.tool.js";

const calculate = async (input) =>
  JSON.parse(await calculatorTool.execute(input));

test("calculator adds two numbers", async () => {
  const result = await calculate({
    operation: "add",
    a: 10,
    b: 20,
  });

  assert.equal(result.result, 30);
});

test("calculator subtracts two numbers", async () => {
  const result = await calculate({
    operation: "subtract",
    a: 20,
    b: 10,
  });

  assert.equal(result.result, 10);
});

test("calculator multiplies two numbers", async () => {
  const result = await calculate({
    operation: "multiply",
    a: 10,
    b: 5,
  });

  assert.equal(result.result, 50);
});

test("calculator divides two numbers", async () => {
  const result = await calculate({
    operation: "divide",
    a: 20,
    b: 5,
  });

  assert.equal(result.result, 4);
});

test("calculator rejects division by zero", async () => {
  const result = await calculatorTool.execute({
    operation: "divide",
    a: 10,
    b: 0,
  });

  assert.equal(result.success, false);
  assert.match(result.error, /Division by zero/);
});
