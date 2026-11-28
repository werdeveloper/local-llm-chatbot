"""
FastAPI backend for the Llama3 chatbot.
Same API as the Node/Express server (server/server.js), so the React app works with either.

Run:  uvicorn main:app --reload --port 8000
"""

import json
from contextlib import asynccontextmanager
from typing import Literal

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

OLLAMA_BASE = "http://localhost:11434"
DEFAULT_MODEL = "llama3"

# System prompt = the "personality" of the bot. Sent first in every request.
SYSTEM_PROMPT = {
    "role": "system",
    "content": "You are a helpful, friendly assistant. Keep answers clear and short.",
}


# ---------- Request body schema (Pydantic validates it automatically) ----------
class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    model: str = Field(default=DEFAULT_MODEL, min_length=1)
    messages: list[Message] = Field(min_length=1)


# ---------- One shared HTTP client for the whole app ----------
# Reusing one client keeps connections to Ollama open (connection pooling),
# instead of opening a new TCP connection on every request.
@asynccontextmanager
async def lifespan(app: FastAPI):
    # read=None -> no read timeout: the first token can take a while when
    # Ollama is loading the model into memory.
    app.state.http = httpx.AsyncClient(
        base_url=OLLAMA_BASE,
        timeout=httpx.Timeout(10.0, read=None),
    )
    yield
    await app.state.http.aclose()


app = FastAPI(title="Llama3 Chat API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# FastAPI returns 422 for bad bodies by default. Return 400 + {"error": ...}
# so the response shape matches the Node server.
@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    first = exc.errors()[0]
    field = ".".join(str(p) for p in first["loc"][1:]) or "body"
    return JSONResponse(status_code=400, content={"error": f"{field}: {first['msg']}"})


@app.post("/api/chat")
async def chat(body: ChatRequest, request: Request):
    """
    body: { model?: str, messages: [{ role: "user" | "assistant", content: str }] }
    Streams the reply back as plain text chunks.
    """
    http: httpx.AsyncClient = request.app.state.http
    payload = {
        "model": body.model,
        "messages": [SYSTEM_PROMPT, *(m.model_dump() for m in body.messages)],
        "stream": True,
    }

    # Open the stream ourselves (instead of `async with`) so we can check the
    # status code BEFORE we start sending a 200 streaming response.
    try:
        ollama_req = http.build_request("POST", "/api/chat", json=payload)
        ollama_res = await http.send(ollama_req, stream=True)
    except httpx.RequestError:
        return JSONResponse(status_code=500, content={"error": "Could not reach Ollama. Is it running?"})

    if ollama_res.status_code != 200:
        # e.g. 404 when the model is not pulled
        detail = (await ollama_res.aread()).decode(errors="replace")
        await ollama_res.aclose()
        return JSONResponse(
            status_code=502,
            content={"error": f"Ollama error {ollama_res.status_code}: {detail}"},
        )

    async def token_stream():
        # Ollama sends NDJSON: one JSON object per line, e.g.
        # {"message":{"role":"assistant","content":"Hel"},"done":false}
        # aiter_lines() does the line buffering for us (in Node we did it by hand).
        try:
            async for line in ollama_res.aiter_lines():
                if not line.strip():
                    continue
                data = json.loads(line)
                content = data.get("message", {}).get("content")
                if content:
                    yield content
                if data.get("done"):
                    break
        except httpx.HTTPError:
            pass  # Ollama connection dropped mid-stream: just end the response
        finally:
            # Runs on normal end AND when the browser disconnects / user clicks Stop
            # (Starlette cancels this generator) -> closes the Ollama request too.
            await ollama_res.aclose()

    return StreamingResponse(
        token_stream(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-cache"},
    )


@app.get("/api/models")
async def models(request: Request):
    """Same list you see with `ollama list` (Ollama's /api/tags endpoint)."""
    try:
        r = await request.app.state.http.get("/api/tags")
        r.raise_for_status()
        names = [m["name"] for m in r.json()["models"]]
        return {"models": names, "default": DEFAULT_MODEL}
    except httpx.HTTPError:
        return JSONResponse(status_code=502, content={"error": "Could not reach Ollama. Is it running?"})


@app.get("/api/health")
async def health():
    return {"ok": True, "defaultModel": DEFAULT_MODEL}
