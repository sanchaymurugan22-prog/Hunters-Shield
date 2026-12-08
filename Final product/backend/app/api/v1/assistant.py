from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.assessments import AssistantChatRequest, AssistantChatResponse
from app.services.gemini_assistant import GeminiAssistantService

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_safety_assistant(
    payload: AssistantChatRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    service = GeminiAssistantService(settings)
    result = await service.respond_to_chat(
        user_id=user.uid,
        message=payload.message,
        language=payload.language,
        scam_signals=payload.scam_signals,
        latest_assessment=payload.latest_assessment,
        history=[item.model_dump() for item in payload.history],
    )
    return AssistantChatResponse(**result)
