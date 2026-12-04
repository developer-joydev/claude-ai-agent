import { executeSecureTool } from "../../services/agent-tool-security.service.js";

const MAX_PLAN_STEPS = 5;

export const executePlan = async ({ plan, toolContext }) => {
  if (!Array.isArray(plan.steps)) {
    throw new Error("Plan must have a steps array");
  }
  if (plan.steps.length > MAX_PLAN_STEPS) {
    throw new Error(
      `Plan exceeds the maximum allowed number of steps. Maximum is ${MAX_PLAN_STEPS}`,
    );
  }
  const executions = [];

  for (const step of plan.steps) {
    try {
      // const result = await executeTool(step.tool, step.input);
      const result = await executeSecureTool({
        name: step.tool,
        input: step.input,
        context: toolContext, // prevents the planner from resetting the tool-call budget between steps
      });
      executions.push({
        stepId: step.id,
        description: step.description,
        tool: step.tool,
        status: "completed",
        result,
      });
    } catch (error) {
      executions.push({
        stepId: step.id,
        description: step.description,
        tool: step.tool,
        status: "failed",
        error: error.message,
      });

      // Stop the plan if a required step fails
      break;
    }
  }

  return executions;
};
