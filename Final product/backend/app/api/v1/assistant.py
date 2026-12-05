from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.assessments import AssistantChatRequest, AssistantChatResponse
from app.services.safety_assistant import SafetyAssistantService

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_safety_assistant(
    payload: AssistantChatRequest,
    _: AuthenticatedUser = Depends(get_current_user),
):
    service = SafetyAssistantService()
    result = service.respond_to_chat(
        message=payload.message,
        language=payload.language,
        scam_signals=payload.scam_signals,
        latest_assessment=payload.latest_assessment,
    )
    return AssistantChatResponse(**result)
