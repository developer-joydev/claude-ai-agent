import { calculatorTool } from "./calculator.tool.js";
import { datetimeTool } from "./datetime.tool.js";

const registeredTools = [datetimeTool, calculatorTool];

const toolMap = new Map(registeredTools.map((tool) => [tool.name, tool]));

export const getToolDefinitions = () => {
  return registeredTools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema,
  }));
};

export const executeTool = async (name, input) => {
  const tool = toolMap.get(name);
  if (!tool) {
    throw new Error(`Tool ${name} not found`);
  }
  return tool.execute(input);
};
