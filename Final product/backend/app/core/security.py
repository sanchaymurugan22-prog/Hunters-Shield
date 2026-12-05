import json
import logging
from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException, status

from app.core.config import Settings, get_settings

logger = logging.getLogger("hunters_shield.security")

_firebase_app = None
_firebase_init_attempted = False


@dataclass
class AuthenticatedUser:
    uid: str
    email: Optional[str] = None
    is_demo: bool = False
    auth_provider: str = "firebase"


def _init_firebase_admin(settings: Settings) -> bool:
    global _firebase_app, _firebase_init_attempted
    if _firebase_app is not None:
        return True
    if _firebase_init_attempted:
        return False

    _firebase_init_attempted = True
    try:
        import firebase_admin
        from firebase_admin import credentials

        if firebase_admin._apps:
            _firebase_app = firebase_admin.get_app()
            return True

        if settings.firebase_service_account_json.strip():
            cert_dict = json.loads(settings.firebase_service_account_json)
            cred = credentials.Certificate(cert_dict)
            _firebase_app = firebase_admin.initialize_app(
                cred, {"projectId": settings.firebase_project_id}
            )
            logger.info("Initialized Firebase Admin SDK from FIREBASE_SERVICE_ACCOUNT_JSON.")
            return True

        if settings.google_application_credentials.strip():
            cred = credentials.Certificate(settings.google_application_credentials.strip())
            _firebase_app = firebase_admin.initialize_app(
                cred, {"projectId": settings.firebase_project_id}
            )
            logger.info("Initialized Firebase Admin SDK from GOOGLE_APPLICATION_CREDENTIALS.")
            return True

        # Fall back to ADC or projectId-only verification if running in GCP/Firebase environment
        if settings.firebase_project_id:
            _firebase_app = firebase_admin.initialize_app(
                options={"projectId": settings.firebase_project_id}
            )
            logger.info(
                "Initialized Firebase Admin SDK with projectId=%s (public ID token verification).",
                settings.firebase_project_id,
            )
            return True
    except Exception as exc:
        logger.warning("Firebase Admin initialization skipped or failed: %s", exc)
    return False


def get_firestore_client(settings: Settings):
    if not _init_firebase_admin(settings):
        return None
    try:
        from firebase_admin import firestore

        return firestore.client()
    except Exception as exc:
        logger.warning("Firestore client unavailable: %s", exc)
        return None


async def verify_app_check_if_enabled(
    x_firebase_appcheck: Optional[str] = Header(default=None, alias="X-Firebase-AppCheck"),
    settings: Settings = Depends(get_settings),
) -> None:
    if not settings.firebase_app_check_enabled:
        return
    if not x_firebase_appcheck:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Firebase App Check token.",
        )
    if not _init_firebase_admin(settings):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase Admin SDK unavailable for App Check verification.",
        )
    try:
        from firebase_admin import app_check

        app_check.verify_token(x_firebase_appcheck)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Firebase App Check token.",
        )


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    _: None = Depends(verify_app_check_if_enabled),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    if not settings.firebase_auth_required:
        return AuthenticatedUser(uid="anonymous-dev", is_demo=True, auth_provider="disabled")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer authentication token.",
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty authentication token.",
        )

    # Local prototype token allowed ONLY in non-production when explicitly enabled
    if (
        token == "DEV_LOCAL_DEMO_TOKEN"
        and settings.app_env != "production"
        and settings.dev_allow_mock_auth
    ):
        return AuthenticatedUser(
            uid="local-demo-user",
            email="demo@huntersshield.local",
            is_demo=True,
            auth_provider="local_demo",
        )

    if not _init_firebase_admin(settings):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase token verification is not configured on the backend.",
        )

    try:
        from firebase_admin import auth

        decoded = auth.verify_id_token(token)
        return AuthenticatedUser(
            uid=decoded["uid"],
            email=decoded.get("email"),
            is_demo=False,
            auth_provider="firebase",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase authentication token.",
        )
