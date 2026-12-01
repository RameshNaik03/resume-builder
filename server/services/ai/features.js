// Every feature that uses AI, with what the layer needs to know about it:
//   log    - the prefix of its log lines
//   done   - how a notice says what the AI did ("Tailored with Ollama (qwen2.5:7b)")
//   rules  - how a notice says the rules did it instead
//   claude - the Claude model and effort for it (Ollama uses OLLAMA_MODEL for everything);
//            fallbacks: Claude's server-side fallback to another model when this one is busy
export const FEATURES = {
  import: {
    log: "AI resume import",
    done: "Imported with",
    rules: "imported with the rule-based parser",
    claude: { model: "claude-haiku-5-5", effort: "low", fallbacks: false }, // Fast and low-cost, good at extraction
  },
  "ats-review": {
    log: "AI ATS review",
    done: "Reviewed with",
    rules: "checked with rules only",
    claude: { model: "claude-opus-5-5", effort: "medium", fallbacks: true },
  },
  optimize: {
    log: "AI bullet rewrite",
    done: "Bullets rewritten with",
    rules: "optimized with rules only",
    claude: { model: "claude-opus-5-5", effort: "medium", fallbacks: true },
  },
  "job-analysis": {
    log: "AI job analysis",
    done: "Job description read with",
    rules: "read with rules only",
    claude: { model: "claude-opus-5-5", effort: "low", fallbacks: true, timeoutMs: 60 * 1000 },
  },
  tailor: {
    log: "AI tailoring",
    done: "Tailored with",
    rules: "tailored with rules only",
    claude: { model: "claude-opus-5-5", effort: "medium", fallbacks: true },
  },
  "cover-letter": {
    log: "AI cover letter",
    done: "Written with",
    rules: "written from templates",
    claude: { model: "claude-opus-5-5", effort: "medium", fallbacks: true },
  },
};

// Temperatures: low where the output must stick to the input, a little higher for prose
export const TEMPERATURE = { extraction: 0.1, tailoring: 0.2, review: 0.2, letter: 0.6 };

export const featureOf = (name) => FEATURES[name] ?? { log: `AI ${name ?? "request"}`, done: "Done with", rules: "done with rules only", claude: { model: "claude-opus-5-5", effort: "medium", fallbacks: true } };
