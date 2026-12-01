// A provider's failure, with a reason the layer turns into a notice:
//   timeout, unavailable, model_missing, invalid_output, too_long, refusal, auth, rate_limit, error
// The message is for the log: it never contains the prompt or the model's output.
export class AIProviderError extends Error {
  constructor(reason, message) {
    super(message);
    this.name = "AIProviderError";
    this.reason = reason;
  }
}
