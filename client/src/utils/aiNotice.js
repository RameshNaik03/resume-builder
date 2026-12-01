import toast from "./toast";

// The server's AI notice for a result: which provider and model did the work ("Tailored with
// Ollama (qwen2.5:7b).") or why the rules did it instead ("Ollama (qwen2.5:7b) took longer than
// 120 seconds ..., so this was tailored with rules only."). null when AI is switched off.
// A fallback notice stays up longer: it explains why the result is rule-based.
export const isFallbackNotice = (notice) => /rules only|rule-based|from templates|instead:/.test(notice ?? "");

export function showAiNotice(notice) {
  if (!notice) return;
  toast(notice, { icon: isFallbackNotice(notice) ? "⚠️" : "✨", duration: isFallbackNotice(notice) ? 10000 : 4000 });
}
