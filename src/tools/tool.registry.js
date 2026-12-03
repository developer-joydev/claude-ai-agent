import { AGENT_SECURITY } from "../config/agent-security.config.js";
import { calculatorTool } from "./calculator.tool.js";
import { datetimeTool } from "./datetime.tool.js";
import { documentSearchTool } from "./document-search.tool.js";

const registeredTools = [datetimeTool, calculatorTool, documentSearchTool];

const toolMap = new Map(registeredTools.map((tool) => [tool.name, tool]));

export const getToolDefinitions = () => {
  return registeredTools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema,
  }));
};

export const executeTool = async (name, input, context = {}) => {
  const tool = toolMap.get(name);
  if (!tool) {
    throw new Error(`Tool ${name} not found`);
  }
  return tool.execute(input, context);
};

export const agentToolDefinitions = getToolDefinitions().filter((tool) =>
  AGENT_SECURITY.allowedTools.includes(tool.name),
);
