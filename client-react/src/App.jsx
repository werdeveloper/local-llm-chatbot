import { useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Message from "./components/Message.jsx";
import ModelPicker from "./components/ModelPicker.jsx";
import {
  loadChats, saveChats, loadActiveId, saveActiveId, loadLastModel, saveLastModel,
} from "./storage.js";

const newId = () => crypto.randomUUID();
const makeTitle = (text) => (text.length > 40 ? text.slice(0, 40) + "…" : text);

export default function App() {
  // Lazy initial state: the function runs only on the first render, not on every render
  const [chats, setChats] = useState(loadChats);
  const [activeId, setActiveId] = useState(loadActiveId);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(loadLastModel);
  const [input, setInput] = useState("");
  const [loadingId, setLoadingId] = useState(null); // id of the chat that is streaming
  const [error, setError] = useState("");

  const abortRef = useRef(null);
  const bottomRef = useRef(null);

  const activeChat = chats.find((c) => c.id === activeId) ?? null;
  const messages = activeChat?.messages ?? [];
  const loading = loadingId !== null;
  // A saved chat keeps the model it was started with
  const model = activeChat?.model ?? selectedModel ?? "";

  // ---- Load models once (same list as `ollama list`) ----
  useEffect(() => {
    fetch("/api/models")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Could not load models. Is the server running?"))))
      .then(({ models, default: def }) => {
        setModels(models);
        // Keep the saved model if it still exists, else prefer the default.
        // "llama3" should match "llama3:latest".
        setSelectedModel((cur) =>
          cur && models.includes(cur)
            ? cur
            : models.find((m) => m === def || m.startsWith(def + ":")) ?? models[0] ?? ""
        );
      })
      .catch((err) => setError(err.message));
  }, []);

  // ---- Persist to localStorage ----
  // Skip saving while a reply is streaming, otherwise we would JSON.stringify
  // all chats on every token. It saves once when streaming finishes.
  useEffect(() => {
    if (!loading) saveChats(chats);
  }, [chats, loading]);
  useEffect(() => saveActiveId(activeId), [activeId]);
  useEffect(() => {
    if (selectedModel) saveLastModel(selectedModel);
  }, [selectedModel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Update one chat by id. By id (not "the active chat") so tokens still land
  // in the right chat even if the user switches chats while it is streaming.
  function updateChat(id, fn) {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...fn(c), updatedAt: Date.now() } : c)));
  }

  async function sendMessage(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading || !model) return;

    let chatId = activeId;
    let history;

    if (!activeChat) {
      // First message -> create the chat now (so empty chats are never saved)
      chatId = newId();
      history = [{ role: "user", content: text }];
      const chat = {
        id: chatId,
        title: makeTitle(text),
        model,
        messages: [...history, { role: "assistant", content: "" }],
        updatedAt: Date.now(),
      };
      setChats((prev) => [...prev, chat]);
      setActiveId(chatId);
    } else {
      history = [...activeChat.messages, { role: "user", content: text }];
      updateChat(chatId, (c) => ({ ...c, messages: [...history, { role: "assistant", content: "" }] }));
    }

    setInput("");
    setError("");
    setLoadingId(chatId);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: history }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const token = decoder.decode(value, { stream: true });

        updateChat(chatId, (c) => {
          const msgs = [...c.messages];
          const last = msgs[msgs.length - 1];
          msgs[msgs.length - 1] = { ...last, content: last.content + token };
          return { ...c, messages: msgs };
        });
      }
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      // Drop the assistant bubble if no text ever arrived (error or instant Stop)
      updateChat(chatId, (c) => {
        const last = c.messages[c.messages.length - 1];
        return last?.role === "assistant" && last.content === ""
          ? { ...c, messages: c.messages.slice(0, -1) }
          : c;
      });
      setLoadingId(null);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  function newChat() {
    setActiveId(null); // the chat object is created on the first message
    setError("");
  }

  function selectChat(id) {
    setActiveId(id);
    setError("");
  }

  function deleteChat(id) {
    if (id === loadingId) stop();
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  }

  function changeModel(m) {
    setSelectedModel(m);
    if (activeChat) updateChat(activeChat.id, (c) => ({ ...c, model: m }));
  }

  const streamingHere = activeId !== null && loadingId === activeId;

  return (
    <div className="layout">
      <Sidebar
        chats={chats}
        activeId={activeId}
        onSelect={selectChat}
        onNew={newChat}
        onDelete={deleteChat}
      />

      <div className="app">
        <header>
          <h1>🦙 {activeChat?.title ?? "New chat"}</h1>
          <ModelPicker models={models} value={model} onChange={changeModel} disabled={loading} />
        </header>

        <main className="chat">
          {messages.length === 0 && (
            <p className="empty">Ask me anything. Running locally on {model || "Ollama"}.</p>
          )}

          {messages.map((m, i) => (
            <Message
              key={i}
              role={m.role}
              content={m.content}
              typing={streamingHere && i === messages.length - 1 && m.content === ""}
            />
          ))}

          {error && <p className="error">⚠ {error}</p>}
          <div ref={bottomRef} />
        </main>

        <form className="composer" onSubmit={sendMessage}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Enter = send, Shift+Enter = new line
              if (e.key === "Enter" && !e.shiftKey) sendMessage(e);
            }}
            placeholder="Type a message… (Shift+Enter for new line)"
            rows={1}
            autoFocus
          />
          {loading ? (
            <button type="button" className="stop" onClick={stop}>Stop</button>
          ) : (
            <button type="submit" disabled={!input.trim() || !model}>Send</button>
          )}
        </form>
      </div>
    </div>
  );
}
