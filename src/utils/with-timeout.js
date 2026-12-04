/**
 * Timeout for expensive agent operations
 * an application-level deadline in the conversation service or agent service.
 */
export const withTimeout = async (
  operation,
  timeoutMs,
  message = "Operation timed out.",
) => {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });

  try {
    return await Promise.race([operation, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
};
