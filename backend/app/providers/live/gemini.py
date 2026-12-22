"""Google Gemini through its REST API. The key stays on this server and is never sent to the app."""

import httpx

from app.providers.base import AiModel

URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class GeminiAiModel(AiModel):
    def __init__(self, api_key: str, model: str, timeout: float = 12.0) -> None:
        self._key = api_key
        self._model = model
        self._timeout = timeout

    async def generate(self, system: str, prompt: str) -> str:
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 600,
                "responseMimeType": "application/json",
            },
        }
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                URL.format(model=self._model), json=body, headers={"x-goog-api-key": self._key}
            )
            response.raise_for_status()
            data = response.json()
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts)
