import { z } from "zod";
import { AGENT_SECURITY } from "../../config/agent-security.config.js";
import { getToolDefinitions } from "../../tools/tool.registry.js";

const planSchema = z.object({
  steps: z
    .array(
      z.object({
        id: z.string(),
        description: z.string(),
        tool: z.string().min(1),
        input: z.record(z.string(), z.unknown()),
      }),
    )
    .max(AGENT_SECURITY.maxPlanningSteps),
});

const PLANNER_INSTRUCTIONS = `
You are a task planning component for an AI assistant.

Analyze the user's latest request and decide which registered tools,
if any, are needed.

Rules:
- Return only valid JSON.
- Use only the tools provided in the available tools list.
- Never invent tool names or tool inputs.
- Create at most 5 steps.
- Put steps in the order they should be executed.
- Each step must have an id, description, tool, and input.
- Use an empty steps array when no tool execution is needed.
- Do not include explanations outside the JSON.

Required format:
{
  "steps": [
    {
      "id": "step_1",
      "description": "Description of the task",
      "tool": "calculator",
      "input": {
        "operation": "multiply",
        "a": 12,
        "b": 450
      }
    }
  ]
}
`;

const parsePlan = (response) => {
  const cleaned = response
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");

  const parsed = JSON.parse(cleaned);
  return planSchema.parse(parsed);
};

export const createPlan = async ({ provider, model, system, messages }) => {
  const toolDefinitions = getToolDefinitions();

  const availableTools = toolDefinitions.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema,
  }));

  const result = await provider.generateResponse({
    model,
    maxTokens: 1000,
    system: `${system}\n\n${PLANNER_INSTRUCTIONS}\n\nAvailable tools:\n${JSON.stringify(availableTools)}`,
    messages,
  });

  const plan = parsePlan(result.message);

  // const allowedToolNames = new Set(availableTools.map((tool) => tool.name));
  const allowedTools = new Set(AGENT_SECURITY.allowedTools);

  for (const step of plan.steps) {
    if (!allowedTools.has(step.tool)) {
      throw new Error(`Planner selected an unknown tool: ${step.tool}`);
    }
  }

  return plan;
};
