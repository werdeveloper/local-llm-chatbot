import express from "express";
import cors from "cors";

const app = express();
const PORT = 5000;
const OLLAMA_BASE = "http://localhost:11434";
const DEFAULT_MODEL = "llama3";

app.use(cors());
app.use(express.json());

// System prompt = the "personality" of the bot. Sent first in every request.
const SYSTEM_PROMPT = {
  role: "system",
  content: "You are a helpful, friendly assistant. Keep answers clear and short.",
};

/**
 * POST /api/chat
 * body: { model?: string, messages: [{ role: "user" | "assistant", content: string }] }
 * Streams the reply back as plain text chunks.
 */
app.post("/api/chat", async (req, res) => {
  const { messages, model = DEFAULT_MODEL } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages array is required" });
  }
  if (typeof model !== "string" || !model.trim()) {
    return res.status(400).json({ error: "model must be a non-empty string" });
  }

  // If the browser closes / user clicks Stop, cancel the Ollama request too.
  const controller = new AbortController();
  res.on("close", () => controller.abort());

  try {
    const ollamaRes = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [SYSTEM_PROMPT, ...messages],
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!ollamaRes.ok) {
      // e.g. 404 when the model is not pulled
      const detail = await ollamaRes.text().catch(() => "");
      return res.status(502).json({ error: `Ollama error ${ollamaRes.status}: ${detail}` });
    }

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");

    // Ollama sends NDJSON: one JSON object per line, e.g.
    // {"message":{"role":"assistant","content":"Hel"},"done":false}
    const decoder = new TextDecoder();
    let buffer = "";

    for await (const chunk of ollamaRes.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop(); // last piece may be an incomplete line; keep it

      for (const line of lines) {
        if (!line.trim()) continue;
        const data = JSON.parse(line);
        if (data.message?.content) res.write(data.message.content);
        if (data.done) return res.end();
      }
    }
    res.end();
  } catch (err) {
    if (err.name === "AbortError") return; // client went away, nothing to send
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Could not reach Ollama. Is it running?" });
    } else {
      res.end();
    }
  }
});

/**
 * GET /api/models -> { models: ["llama3:latest", ...], default: "llama3" }
 * Same list you see with `ollama list` (Ollama's /api/tags endpoint).
 */
app.get("/api/models", async (_req, res) => {
  try {
    const r = await fetch(`${OLLAMA_BASE}/api/tags`);
    if (!r.ok) throw new Error(`status ${r.status}`);
    const data = await r.json();
    res.json({ models: data.models.map((m) => m.name), default: DEFAULT_MODEL });
  } catch {
    res.status(502).json({ error: "Could not reach Ollama. Is it running?" });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true, defaultModel: DEFAULT_MODEL }));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
