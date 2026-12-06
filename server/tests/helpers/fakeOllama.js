import http from "node:http";
import { EventEmitter, once } from "node:events";
import { resetOllamaHealth } from "../../services/ai/ollama.js";

// A local stand-in for Ollama (/api/tags and /api/chat), so the Ollama code paths are tested
// without Ollama installed: CI never needs it. Points the app at it with AI_PROVIDERS=ollama.
//   respond(request) - what the model "writes" for one /api/chat request:
//       an object                -> its JSON is the message content (a valid answer)
//       { raw: "text" }          -> that text is the content (e.g. invalid JSON)
//       { status, error }        -> an HTTP error, e.g. { status: 404, error: 'model "x" not found' }
//       { status, html }         -> an HTTP error whose body isn't JSON (e.g. a proxy's error page)
//       { delayMs, answer }      -> waits, then answers with `answer` (for timeouts)
//       { doneReason: "length" } -> an answer cut off at num_predict
//     request is the parsed /api/chat body: { model, messages, format, options, stream }
//   options:
//     models    - the models /api/tags lists (default: the configured one)
//     model     - OLLAMA_MODEL (default qwen2.5:7b)
//     timeoutMs - OLLAMA_TIMEOUT_MS (default: not set, so the app's default)
//     providers - AI_PROVIDERS (default "ollama")
//     apiKey    - OLLAMA_API_KEY (default: not set)
//     cloud     - true to act as Ollama Cloud (OLLAMA_CLOUD=true: this server isn't ollama.com)
// Returns { url, requests, headers, tagsHeaders, tagsRequests, dropped, answeredLate, whenRequests, whenDropped, close }:
//   requests      - the /api/chat bodies received
//   headers       - the /api/chat requests' headers (tagsHeaders: /api/tags's)
//   dropped       - delayed requests the app hung up on before they were answered
//   answeredLate  - delayed requests that were answered (the app waited for them)
//   whenRequests(n), whenDropped(n) - promises for "n requests received" / "n dropped", so tests
//                   wait for the event rather than for time to pass
export async function startFakeOllama(respond, { models, model = "qwen2.5:7b", timeoutMs, providers = "ollama", apiKey, cloud = false } = {}) {
  const requests = [];
  const headers = [];
  const tagsHeaders = [];
  let tagsRequests = 0;
  let dropped = 0; // Delayed requests the app hung up on before the answer (a timeout or a cancel)
  let answeredLate = 0; // Delayed requests that did get their answer
  // Tests wait for these events instead of sleeping: "request" and "dropped"
  const events = new EventEmitter();
  const whenCount = (event, read) => (count) =>
    new Promise((resolve) => {
      const check = () => {
        if (read() < count) return;
        events.off(event, check);
        resolve();
      };
      events.on(event, check);
      check();
    });
  const send = (res, status, body) => {
    if (res.destroyed) return;
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  const answer = (res, request, reply) => {
    if (reply?.delayMs) {
      let answered = false;
      const timer = setTimeout(() => {
        answered = true;
        answeredLate++;
        answer(res, request, reply.answer ?? {});
      }, reply.delayMs);
      res.on("close", () => {
        clearTimeout(timer);
        if (answered) return;
        dropped++;
        events.emit("dropped");
      });
      return;
    }
    if (reply?.html) {
      res.writeHead(reply.status ?? 502, { "content-type": "text/html" });
      return res.end(reply.html);
    }
    if (reply?.error) return send(res, reply.status ?? 500, { error: reply.error });
    const content = reply?.raw ?? JSON.stringify(reply ?? {});
    send(res, 200, {
      model: request.model,
      created_at: new Date().toISOString(),
      message: { role: "assistant", content },
      done: true,
      done_reason: reply?.doneReason ?? "stop",
      prompt_eval_count: 120,
      eval_count: 45,
    });
  };

  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (req.method === "GET" && req.url === "/api/tags") {
        tagsRequests++;
        tagsHeaders.push(req.headers);
        return send(res, 200, { models: (models ?? [model]).map((name) => ({ name, model: name, size: 4_700_000_000 })) });
      }
      if (req.method === "POST" && req.url === "/api/chat") {
        const request = JSON.parse(body || "{}");
        requests.push(request);
        headers.push(req.headers);
        events.emit("request");
        return answer(res, request, respond(request));
      }
      send(res, 404, { error: "not found" });
    });
  }).listen(0);
  await once(server, "listening");

  const url = `http://localhost:${server.address().port}`;
  const previous = Object.fromEntries(["AI_PROVIDERS", "OLLAMA_URL", "OLLAMA_MODEL", "OLLAMA_TIMEOUT_MS", "OLLAMA_API_KEY", "OLLAMA_CLOUD"].map((key) => [key, process.env[key]]));
  process.env.AI_PROVIDERS = providers;
  process.env.OLLAMA_URL = url;
  process.env.OLLAMA_MODEL = model;
  if (timeoutMs) process.env.OLLAMA_TIMEOUT_MS = String(timeoutMs);
  if (apiKey) process.env.OLLAMA_API_KEY = apiKey;
  else delete process.env.OLLAMA_API_KEY;
  if (cloud) process.env.OLLAMA_CLOUD = "true";
  else delete process.env.OLLAMA_CLOUD;
  resetOllamaHealth();
  return {
    url,
    requests,
    headers,
    tagsHeaders,
    get tagsRequests() {
      return tagsRequests;
    },
    get dropped() {
      return dropped;
    },
    get answeredLate() {
      return answeredLate;
    },
    whenRequests: whenCount("request", () => requests.length),
    whenDropped: whenCount("dropped", () => dropped),
    close: () => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      resetOllamaHealth();
      server.closeAllConnections();
      server.close();
    },
  };
}
