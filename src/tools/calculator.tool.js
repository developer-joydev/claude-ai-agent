import { z } from "zod";

const calculatorInputSchema = z
  .object({
    operation: z.enum(["add", "subtract", "multiply", "divide"]),
    a: z.number().finite(),
    b: z.number().finite(),
  })
  .strict();

const execute = async (input) => {
  const { operation, a, b } = calculatorInputSchema.parse(input);
  try {
    let result;
    switch (operation) {
      case "add":
        result = a + b;
        break;
      case "subtract":
        result = a - b;
        break;
      case "multiply":
        result = a * b;
        break;
      case "divide":
        if (b === 0) {
          throw new Error("Division by zero is not allowed");
        }
        result = a / b;
        break;
      default:
        throw new Error("Invalid calculator operation");
    }
    if (!Number.isFinite(result)) {
      throw new Error("Result is not a finite number");
    }
    return JSON.stringify({ result });
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

export const calculatorTool = {
  name: "calculator",
  description:
    "Perform basic arithmetic operations: addition, subtraction, multiplication, division",
  input_schema: {
    type: "object",
    properties: {
      operation: {
        type: "string",
        enum: ["add", "subtract", "multiply", "divide"],
        description: "The arithmetic operation to perform",
      },
      a: {
        type: "number",
        description: "The first operand",
      },
      b: {
        type: "number",
        description: "The second operand",
      },
    },
    required: ["operation", "a", "b"],
    additionalProperties: false,
  },
  execute,
};
