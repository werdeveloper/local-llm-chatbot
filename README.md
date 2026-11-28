# 🦙 Llama3 - Local LLM Chatbot (React + Node.js / Python + Ollama)

A ChatGPT-style chatbot that runs **fully on your own computer**, using Meta's **Llama 3** model through [Ollama](https://ollama.com).
No API keys or cloud services, and your chats stay on your computer.

The frontend is **React (Vite)**. For the backend you can use **either**:
- **Node.js + Express**, or
- **Python + FastAPI**

Both backends have the same API, so the React app works with either one.

---

## ✨ Features

- ⚡ **Streaming replies**: the answer appears word by word, like ChatGPT
- ⏹️ **Stop button**: stops the reply and the model's work on the server
- 📝 **Markdown output**: code blocks, lists, tables and links
- 💾 **Saved chats**: stored in the browser's `localStorage`, so they survive a page refresh
- 🗂️ **Sidebar**: start a new chat, switch between chats, delete a chat
- 🔀 **Model picker**: lists every model you have pulled in Ollama, and each chat remembers its model

---

## 🏗️ How It Works

```
┌──────────────┐  /api/chat  ┌──────────────┐     ┌────────────────────────┐     ┌──────────────┐
│ React (Vite) │ ──────────▶ │  Vite proxy  │ ──▶ │ Express  :5000         │ ──▶ │ Ollama :11434│
│   :5173      │ ◀────────── │              │ ◀── │   OR FastAPI :8000     │ ◀── │   (llama3)   │
└──────────────┘  streamed   └──────────────┘     └────────────────────────┘     └──────────────┘
                   tokens
```

1. React sends the **full chat history** to `/api/chat`. The model has no memory, so it needs the whole conversation every time.
2. The backend adds a system prompt and forwards the request to Ollama with `stream: true`.
3. Ollama sends back **NDJSON** (one JSON object per line). The backend takes out the text and streams it to the browser.
4. React reads the stream with `response.body.getReader()` and adds each piece of text to the message on screen.

---

## 📁 Project Structure

```
llama3-chatbot/
├── client-react/            # React frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Message.jsx      # chat bubble + Markdown rendering
│   │   │   ├── ModelPicker.jsx  # model dropdown
│   │   │   └── Sidebar.jsx      # saved chats list
│   │   ├── App.jsx              # main chat logic + streaming
│   │   ├── App.css
│   │   ├── storage.js           # localStorage helpers
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js           # /api proxy → Node (5000) or Python (8000)
│   └── package.json
│
├── server-node/             # Backend option A: Node.js + Express
│   ├── server.js
│   └── package.json
│
├── server-python/           # Backend option B: Python + FastAPI
│   ├── main.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

---

## ✅ Prerequisites

| Tool | Version | Needed for | Check with |
|---|---|---|---|
| [Ollama](https://ollama.com/download) | latest | Running the model | `ollama --version` |
| [Node.js](https://nodejs.org) | 18 or newer (20+ recommended) | React frontend, Node backend | `node -v` |
| [Python](https://www.python.org/downloads/) | 3.10 or newer | Python backend only | `python --version` |
| [Git](https://git-scm.com) | any | Cloning the repo | `git --version` |

> 💡 You need **about 8 GB of RAM** for `llama3` (8B). The model download is about **4.7 GB**.

---

## 🚀 Getting Started

### Step 1: Clone the repository

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

### Step 2: Install Ollama and download Llama 3

1. Download and install Ollama from **https://ollama.com/download**.
2. Pull the model (this happens only once):

   ```bash
   ollama pull llama3
   ```

3. Make sure the model is there:

   ```bash
   ollama list
   ```

   You should see `llama3:latest` in the list.

4. Make sure Ollama is running. On Windows and macOS, the desktop app starts it automatically. If it isn't running, start it yourself:

   ```bash
   ollama serve
   ```

   To check, open http://localhost:11434 in your browser. It should say **"Ollama is running"**.

### Step 3: Choose and start ONE backend

Choose **Option A (Node.js)** or **Option B (Python)**. You only need one of them.

---

#### 🟩 Option A: Node.js + Express backend (port 5000)

Open a **new terminal**:

```bash
cd server-node
npm install
npm run dev
```

You should see:

```
Server running on http://localhost:5000
```

---

#### 🐍 Option B: Python + FastAPI backend (port 8000)

Open a **new terminal** and copy the block for **your terminal**. The activate command is different in each one.

> 🔎 **Which terminal am I in?** Git Bash shows `$`, PowerShell shows `PS C:\...>`, and CMD shows `C:\...>`.

<details open>
<summary><b>🪟 Windows: Git Bash</b></summary>

```bash
cd server-python

# 1. Create a virtual environment (first time only)
python -m venv .venv

# 2. Activate it (forward slashes + "source")
source .venv/Scripts/activate

# 3. Install dependencies (first time only)
pip install -r requirements.txt

# 4. Start the server
uvicorn main:app --reload --port 8000
```

> ⚠️ Don't use `.venv\Scripts\activate` in Git Bash. Bash removes the `\` characters, so you get `bash: .venvScriptsactivate: command not found`.

</details>

<details>
<summary><b>🪟 Windows: PowerShell</b></summary>

```powershell
cd server-python

# 1. Create a virtual environment (first time only)
python -m venv .venv

# 2. Activate it
.venv\Scripts\Activate.ps1

# 3. Install dependencies (first time only)
pip install -r requirements.txt

# 4. Start the server
uvicorn main:app --reload --port 8000
```

> ⚠️ If activation fails with *"running scripts is disabled"*, run this once:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

</details>

<details>
<summary><b>🪟 Windows: Command Prompt (CMD)</b></summary>

```bat
cd server-python

:: 1. Create a virtual environment (first time only)
python -m venv .venv

:: 2. Activate it
.venv\Scripts\activate.bat

:: 3. Install dependencies (first time only)
pip install -r requirements.txt

:: 4. Start the server
uvicorn main:app --reload --port 8000
```

</details>

<details>
<summary><b>🍎 macOS / 🐧 Linux</b></summary>

```bash
cd server-python

# 1. Create a virtual environment (first time only)
python3 -m venv .venv

# 2. Activate it
source .venv/bin/activate

# 3. Install dependencies (first time only)
pip install -r requirements.txt

# 4. Start the server
uvicorn main:app --reload --port 8000
```

</details>

✅ Once it's activated, `(.venv)` appears at the start of your prompt. Type `deactivate` when you want to leave the environment.

**Next time**, skip steps 1 and 3. Just run `cd server-python`, activate, and start `uvicorn`.

You should see:

```
Uvicorn running on http://127.0.0.1:8000
```

> 📘 FastAPI creates interactive API docs for you at **http://localhost:8000/docs**

---

### Step 4: Start the React frontend

Open **another new terminal**:

```bash
cd client-react
npm install
```

Then start it with the command that matches the backend you chose:

| Backend you started | Command |
|---|---|
| 🟩 Node.js (port 5000) | `npm run dev` |
| 🐍 Python (port 8000) | `npm run dev:py` |

### Step 5: Open the app 🎉

Go to **http://localhost:5173** and start chatting.

> In total you will have **3 things running**: Ollama, one backend, and the React frontend.

---

## 🔌 API Reference

Both backends expose the same endpoints.

### `GET /api/models`
Returns the models you have pulled in Ollama.

```json
{ "models": ["llama3:latest"], "default": "llama3" }
```

### `POST /api/chat`
Sends the conversation and **streams** the reply back as plain text.

**Request body**
```json
{
  "model": "llama3:latest",
  "messages": [
    { "role": "user", "content": "What is React?" }
  ]
}
```
`model` is optional. If you leave it out, `llama3` is used.

**Try it with curl**
```bash
# Node backend
curl -N -X POST http://localhost:5000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Say hello"}]}'

# Python backend: same request on port 8000
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Say hello"}]}'
```

**Errors**

| Status | When |
|---|---|
| `400` | `messages` is missing or empty, or the body is invalid |
| `502` | Ollama returned an error, for example the model is not pulled |
| `500` | The backend could not reach Ollama |

### `GET /api/health`
```json
{ "ok": true, "defaultModel": "llama3" }
```

---

## 🔄 Using Other Models

Any model from the [Ollama library](https://ollama.com/library) works:

```bash
ollama pull mistral
ollama pull phi3
```

Refresh the page, and the new models will show up in the **Model** dropdown.

To change the **default** model, edit:
- Node: `DEFAULT_MODEL` in `server-node/server.js`
- Python: `DEFAULT_MODEL` in `server-python/main.py`

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| **"Could not reach Ollama. Is it running?"** | Start Ollama (`ollama serve`) and check http://localhost:11434 |
| **"model 'llama3' not found"** | Run `ollama pull llama3` |
| **"Could not load models. Is the server running?"** | Start the backend, and make sure the frontend command matches it (`dev` for Node, `dev:py` for Python) |
| **The first reply is very slow** | This is normal. Ollama loads the model into memory on the first request. Later replies are faster. |
| **Port already in use** | Stop the other process on that port (5000, 8000 or 5173), or change the port in `server.js`, in the `uvicorn --port` command, or in `vite.config.js` |
| **macOS: port 5000 is busy** | AirPlay Receiver uses port 5000. Turn it off in System Settings → General → AirDrop & Handoff, or use the Python backend |
| **`uvicorn` command not found** | Activate the virtual environment first (Step 3, Option B) |
| **`bash: .venvScriptsactivate: command not found`** | You're in Git Bash. Use `source .venv/Scripts/activate` (forward slashes) |
| **`No such file or directory` when activating** | The `.venv` folder doesn't exist yet (it isn't on GitHub). Run `python -m venv .venv` first |
| **`python: command not found` (Git Bash)** | Try `py -m venv .venv`, or reinstall Python with **"Add python.exe to PATH"** ticked |
| **Old chats disappeared** | Chats are saved in the browser. A different browser, private mode, or clearing site data will show an empty list. |

---

## 🧰 Tech Stack

- **Frontend:** React 19, Vite, react-markdown, remark-gfm
- **Backend (Node):** Express, CORS, built-in `fetch` streaming
- **Backend (Python):** FastAPI, Uvicorn, httpx (async streaming), Pydantic
- **LLM:** Llama 3 via Ollama (runs locally)

---

## 📄 License

MIT. Feel free to use and modify.
