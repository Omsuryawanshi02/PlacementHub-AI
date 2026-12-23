import json
import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.schemas.dashboard import JDAnalyzeResponse


async def analyze_job_description(raw_text: str) -> JDAnalyzeResponse:
    """Call external LLM provider when AI_PROVIDER_API_KEY is configured.

    Core application workflows never depend on this service.
    """
    settings = get_settings()
    if not settings.AI_PROVIDER_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI Job Description Analyzer is disabled (AI_PROVIDER_API_KEY not configured).",
        )

    prompt = (
        "Extract structured job details from the following job description. "
        "Return ONLY valid JSON with keys: role (string), required_skills (list of strings), "
        "qualifications (list of strings), experience_level (string), responsibilities (list of strings).\n\n"
        f"{raw_text}"
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.AI_MODEL}:generateContent?key={settings.AI_PROVIDER_API_KEY}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text_out = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text_out)
            return JDAnalyzeResponse.model_validate({**parsed, "ai_generated": True})
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider returned an invalid or unavailable response.",
        ) from exc
