"""Google Gemini through its REST API. The key stays on this server and is never sent to the app."""

import logging

import httpx

from app.providers.base import AiModel

log = logging.getLogger(__name__)

URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
EMBED_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents"


class GeminiAiModel(AiModel):
    def __init__(
        self,
        api_key: str,
        model: str,
        timeout: float = 5.0,  # the app itself waits nine seconds
        embed_model: str = "gemini-embedding-2",
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        """`model` can be a comma-separated list: the next one is tried when one is busy, slow or retired."""
        self._key = api_key
        self._models = [m.strip() for m in model.split(",") if m.strip()]
        self._transport = transport
        self._embed_model = embed_model
        self._timeout = timeout

    async def generate(self, system: str, prompt: str) -> str:
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 1024,
                "responseMimeType": "application/json",
                # Someone is waiting with a scammer on the phone: answer at once. Thinking would also
                # use up the output limit and cut the answer short.
                "thinkingConfig": {"thinkingLevel": "minimal"},
            },
        }
        error: Exception = RuntimeError("No Gemini model is set")
        async with httpx.AsyncClient(timeout=self._timeout, transport=self._transport) as client:
            for model in self._models:
                try:
                    response = await client.post(
                        URL.format(model=model), json=body, headers={"x-goog-api-key": self._key}
                    )
                    response.raise_for_status()
                    parts = response.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
                    if text:
                        return text
                    error = RuntimeError("Empty answer")
                except httpx.HTTPError as e:
                    error = e
                status = error.response.status_code if isinstance(error, httpx.HTTPStatusError) else None
                log.warning("Gemini %s did not answer: %s %s", model, type(error).__name__, status or "")
        raise error

    async def embed(self, texts: list[str]) -> list[list[float]]:
        name = f"models/{self._embed_model}"
        body = {
            "requests": [
                {"model": name, "content": {"parts": [{"text": t}]}, "output_dimensionality": 768}
                for t in texts
            ]
        }
        async with httpx.AsyncClient(timeout=self._timeout, transport=self._transport) as client:
            response = await client.post(
                EMBED_URL.format(model=self._embed_model), json=body, headers={"x-goog-api-key": self._key}
            )
            response.raise_for_status()
            data = response.json()
        return [e["values"] for e in data["embeddings"]]
