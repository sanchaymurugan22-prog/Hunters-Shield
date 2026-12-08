import asyncio
import json
import logging
from dataclasses import dataclass
from typing import Any, Dict, Optional

from fastapi import Depends, Header, HTTPException, status

from app.core.config import Settings, get_settings

logger = logging.getLogger("hunters_shield.security")

_firebase_app = None
_firebase_init_attempted = False
_firebase_has_credentials = False
_public_cert_request = None


@dataclass
class AuthenticatedUser:
    uid: str
    email: Optional[str] = None
    is_demo: bool = False
    auth_provider: str = "firebase"


def _get_public_cert_request():
    global _public_cert_request
    if _public_cert_request is None:
        import cachecontrol
        import requests
        from google.auth.transport import requests as google_requests

        cached_session = cachecontrol.CacheControl(requests.Session())
        _public_cert_request = google_requests.Request(session=cached_session)
    return _public_cert_request


def _init_firebase_admin(settings: Settings) -> bool:
    global _firebase_app, _firebase_init_attempted, _firebase_has_credentials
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
            _firebase_has_credentials = bool(
                settings.firebase_service_account_json.strip()
                or settings.google_application_credentials.strip()
            )
            return True

        project_id = settings.firebase_project_id.strip() or "hunters-shield"

        if settings.firebase_service_account_json.strip():
            cert_dict = json.loads(settings.firebase_service_account_json)
            cred = credentials.Certificate(cert_dict)
            _firebase_app = firebase_admin.initialize_app(
                cred, {"projectId": project_id or cert_dict.get("project_id", "")}
            )
            _firebase_has_credentials = True
            logger.info("Initialized Firebase Admin SDK from FIREBASE_SERVICE_ACCOUNT_JSON.")
            return True

        if settings.google_application_credentials.strip():
            cred = credentials.Certificate(settings.google_application_credentials.strip())
            _firebase_app = firebase_admin.initialize_app(
                cred, {"projectId": project_id}
            )
            _firebase_has_credentials = True
            logger.info("Initialized Firebase Admin SDK from GOOGLE_APPLICATION_CREDENTIALS.")
            return True

        logger.info(
            "No Firebase service-account credentials configured; using public x509 ID token verification for projectId=%s.",
            project_id,
        )
    except Exception as exc:
        logger.warning("Firebase Admin initialization skipped or failed (%s).", type(exc).__name__)
    return False


def get_firestore_client(settings: Settings):
    if not _init_firebase_admin(settings) or not _firebase_has_credentials:
        return None
    try:
        from firebase_admin import firestore

        return firestore.client()
    except Exception as exc:
        logger.warning("Firestore client unavailable (%s).", type(exc).__name__)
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


def _verify_public_firebase_token(token: str, project_id: str) -> Dict[str, Any]:
    """Verify Firebase ID token signature, expiry, audience, and issuer via public Google certs."""
    from google.oauth2 import id_token as google_id_token

    decoded = dict(
        google_id_token.verify_firebase_token(
            token,
            _get_public_cert_request(),
            audience=project_id,
            clock_skew_in_seconds=5,
        )
    )
    sub = decoded.get("sub")
    if not isinstance(sub, str) or not sub or len(sub) > 128:
        raise ValueError("Invalid subject claim in Firebase ID token.")
    decoded["uid"] = sub
    return decoded


def _verify_firebase_id_token(token: str, settings: Settings) -> Dict[str, Any]:
    """Verify Firebase ID token using Admin SDK credentials when configured, else public x509 certs."""
    from google.auth import exceptions as google_auth_exceptions

    project_id = settings.firebase_project_id.strip() or "hunters-shield"

    if _init_firebase_admin(settings) and _firebase_has_credentials:
        from firebase_admin import auth

        try:
            return auth.verify_id_token(token)
        except google_auth_exceptions.DefaultCredentialsError:
            logger.warning("Firebase Admin credentials unavailable during verify_id_token; falling back to public certs.")

    return _verify_public_firebase_token(token, project_id)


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

    parts = token.split(".")
    if len(parts) != 3 or not all(parts):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase authentication token.",
        )

    from google.auth import exceptions as google_auth_exceptions

    try:
        decoded = await asyncio.to_thread(_verify_firebase_id_token, token, settings)
        return AuthenticatedUser(
            uid=decoded["uid"],
            email=decoded.get("email"),
            is_demo=False,
            auth_provider="firebase",
        )
    except HTTPException:
        raise
    except google_auth_exceptions.TransportError as exc:
        logger.warning("Failed to fetch Firebase public verification certificates (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase authentication service is temporarily unavailable.",
        )
    except Exception as exc:
        if type(exc).__name__ == "CertificateFetchError":
            logger.warning("Firebase CertificateFetchError during token verification.")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Firebase authentication service is temporarily unavailable.",
            )
        logger.warning("Firebase ID token rejected (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase authentication token.",
        )
