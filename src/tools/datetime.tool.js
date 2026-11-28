export const datetimeTool = {
  name: "get_current_datetime",
  description:
    "Get the current date and time from the application server in ISO 8601 UTC format",
  input_schema: {
    type: "object",
    properties: {},
    required: [],
    additionalProperties: false,
  },
  execute: async () => {
    return JSON.stringify({
      datetime: new Date().toISOString(),
      timezone: "UTC",
    });
  },
};
