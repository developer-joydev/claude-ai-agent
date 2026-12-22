/**
 * Agent Service
 * Orchestrates agent execution using the appropriate provider
 * It selects the provider, builds the context, executes the model call and returns a consistent result format
 */
import { buildAgentContext } from "../services/agent-context.service.js";
import {
  createToolExecutionContext,
  executeSecureTool,
} from "../services/agent-tool-security.service.js";
import claudeProvider from "../services/ai/claude.provider.js";
import { executePlan } from "../services/planning/plan-executor.service.js";
import { createPlan } from "../services/planning/planner.service.js";
import {
  agentToolDefinitions,
  getToolDefinitions,
} from "../tools/tool.registry.js";
import { assistantAgent } from "./assistant.agent.js";

const providers = {
  anthropic: claudeProvider,
};

export const runAgent = async ({
  agent = assistantAgent,
  messages,
  userId,
  onTextDelta,
  planning = false,
  requestId,
  traceId,
  provider: injectedProvider,
}) => {
  const provider = injectedProvider ?? providers[agent.provider];
  if (!provider) {
    throw new Error(`Provider ${agent.provider} is not supported.`);
  }

  const toolContext = createToolExecutionContext(userId);

  // added request and trace IDs for observability
  toolContext.requestId = requestId;
  toolContext.traceId = traceId;

  const context = await buildAgentContext({ agent, messages, userId });
  const agentMessages = [...context.messages];
  const toolDefinitions = getToolDefinitions();
  const toolExecutions = [];

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let finalResult = null;
  let planningMetadata = null;

  if (planning) {
    const plan = await createPlan({
      provider,
      model: agent.model,
      system: context.system,
      messages: agentMessages,
    });
    const executions = await executePlan({ plan, toolContext });
    planningMetadata = {
      enabled: true,
      steps: plan.steps,
      executions,
    };
    // Add plan execution results to messages
    agentMessages.push({
      role: "user",
      content: [
        "The following execution plan was generated and executed.",
        "Use the results when answering the user's original request.",
        JSON.stringify(planningMetadata, null, 2),
      ].join("\n\n"),
    });
  }

  for (
    let iteration = 0;
    iteration < agent.limits.maxToolIterations;
    iteration++
  ) {
    const generationParams = {
      model: agent.model,
      maxTokens: agent.maxTokens,
      system: context.system,
      messages: agentMessages,
      tools: agentToolDefinitions,
    };

    const result = onTextDelta
      ? await provider.generateResponseStream({
          ...generationParams,
          onTextDelta,
        })
      : await provider.generateResponse(generationParams);
    totalInputTokens += result.usage.inputTokens;
    totalOutputTokens += result.usage.outputTokens;

    const toolUseBlocks = result.content.filter(
      (block) => block.type === "tool_use",
    );
    // Claude has finished tool use
    if (result.metadata.stopReason !== "tool_use") {
      finalResult = result;
      break;
    }

    // Preserve Claude's complete response including tool use blocks in the conversation
    agentMessages.push({
      role: "assistant",
      content: result.content,
    });

    // Execute all requested tools
    const toolResults = await Promise.all(
      toolUseBlocks.map(async (toolCall) => {
        try {
          // const output = await executeTool(toolCall.name, toolCall.input, {
          //   userId,
          // });
          const output = await executeSecureTool({
            name: toolCall.name,
            input: toolCall.input,
            context: toolContext,
          });
          toolExecutions.push({
            name: toolCall.name,
            status: "success",
            sources: output?.sources,
          });
          return {
            type: "tool_result",
            tool_use_id: toolCall.id,
            content: JSON.stringify(output),
          };
        } catch (error) {
          toolExecutions.push({
            name: toolCall.name,
            status: "error",
            error: error.message,
          });
          return {
            type: "tool_result",
            tool_use_id: toolCall.id,
            content: error.message || "Tool execution failed",
            is_error: true,
          };
        }
      }),
    );

    // Tool results are sent in a user back
    agentMessages.push({
      role: "user",
      content: toolResults,
    });
  }

  if (!finalResult) {
    const error = new Error(
      "Agent reached the maximum number of tool execution iterations",
    );
    error.statusCode = 502;
    throw error;
  }

  // Extract retrieved sources from tool executions
  const retrievedSources = toolExecutions
    .filter((execution) => execution.name === "search_documents")
    .flatMap((execution) => execution.sources ?? []);

  return {
    ...finalResult,
    usage: {
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
    },
    metadata: {
      ...finalResult.metadata,
      agentId: agent.id,
      agentName: agent.name,
      provider: agent.provider,
      toolCallCount: toolExecutions.length,
      retrievedSources,
      planning: planningMetadata,
    },
  };
};
