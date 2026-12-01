// How a tailored version used AI, for the match report's note:
//   "used"   - the AI's answer was used (some rewrites may still have been dropped as unsafe)
//   "failed" - AI is configured but its answer wasn't used: too slow, unreachable, or invalid.
//              tailoring.aiNotice says which ("Ollama (qwen2.5:7b) took longer than ...")
//   "off"    - no AI provider is configured
//   null     - not known (no tailoring and no aiEnabled flag)
// tailoring: the job's saved tailoring ({ tailoredWith, aiStatus, aiNotice }), or null for jobs
// tailored before it was saved; aiEnabled: the server's current flag. Jobs tailored before
// aiStatus existed: a notice means AI was configured, no notice means it was off.
export function tailoringAiStatus(tailoring, aiEnabled) {
  if (!tailoring) return aiEnabled === false ? "off" : null;
  if (tailoring.tailoredWith === "rules+ai") return "used";
  if (tailoring.aiStatus) return tailoring.aiStatus;
  return tailoring.aiNotice ? "failed" : "off";
}
