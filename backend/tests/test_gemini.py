"""The Gemini connector, with Google's side played by a stand-in: no key and no network needed."""

import json

import httpx
import pytest

from app.providers.live.gemini import GeminiAiModel


def answer(text: str) -> httpx.Response:
    return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}]})


async def test_asks_for_a_quick_answer_and_keeps_the_key_out_of_the_address() -> None:
    seen: list[httpx.Request] = []

    def google(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return answer('{"reply": "hi"}')

    ai = GeminiAiModel("secret-key", "fast", transport=httpx.MockTransport(google))
    assert await ai.generate("be kind", "hello") == '{"reply": "hi"}'
    config = json.loads(seen[0].content)["generationConfig"]
    assert config["thinkingConfig"] == {"thinkingLevel": "minimal"}
    assert "secret-key" not in str(seen[0].url)


@pytest.mark.parametrize("problem", [404, 429, 503, "slow", "empty"])
async def test_uses_the_second_model_when_the_first_cannot_answer(problem: int | str) -> None:
    def google(request: httpx.Request) -> httpx.Response:
        if "/second:" in str(request.url):
            return answer("ok")
        if problem == "slow":
            raise httpx.ReadTimeout("too slow")
        return answer("") if problem == "empty" else httpx.Response(int(problem))

    ai = GeminiAiModel("k", "first, second", transport=httpx.MockTransport(google))
    assert await ai.generate("s", "p") == "ok"


async def test_says_so_when_no_model_answers() -> None:
    ai = GeminiAiModel("k", "a,b", transport=httpx.MockTransport(lambda _: httpx.Response(429)))
    with pytest.raises(httpx.HTTPStatusError):
        await ai.generate("s", "p")
