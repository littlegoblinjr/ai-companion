from openai import OpenAI
from typing import List, Optional
from datetime import datetime

from app.core.config import settings

_client = None

def get_client():
    global _client
    if _client is None:
        _client = OpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


async def generate_session_summary(messages: List[dict]) -> str:
    """
    Generate a concise summary of a conversation session.
    
    Args:
        messages: List of message dicts with 'role' and 'content'
    
    Returns:
        A brief summary of the session
    """
    # Filter to only user and assistant messages
    conversation = [m for m in messages if m["role"] in ["user", "assistant"]]
    
    if len(conversation) < 2:
        return "Brief conversation, no significant topics discussed."
    
    # Create a prompt for summarization
    summary_prompt = f"""Summarize this therapy conversation in 1-2 brief sentences. Focus on:
- Main topic discussed
- User's emotional state

Conversation:
{chr(10).join([f"{m['role']}: {m['content']}" for m in conversation[-10:]])}

Summary (1-2 sentences, high-level only):"""
    
    response = get_client().chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": summary_prompt}],
        max_tokens=100,  # ~2 sentences, very concise
        temperature=0.3
    )
    
    return response.choices[0].message.content.strip()


async def extract_user_insights(
    messages: List[dict], 
    current_profile: Optional[str] = None
) -> str:
    """
    Extract insights about the user from conversation and update profile.
    
    Args:
        messages: List of message dicts
        current_profile: Existing user profile to update
    
    Returns:
        Updated user profile insights
    """
    conversation = [m for m in messages if m["role"] in ["user", "assistant"]]
    
    if len(conversation) < 4:
        return current_profile or "New user, building profile..."
    
    profile_prompt = f"""Based on this conversation, extract key insights about the user. Focus on:
- Communication preferences (energetic vs calm, direct vs reflective)
- Recurring themes or concerns
- Personality traits
- What helps them feel supported

Current Profile:
{current_profile or "None yet"}

Recent Conversation:
{chr(10).join([f"{m['role']}: {m['content']}" for m in conversation[-10:]])}

Updated Profile (bullet points, 4-6 insights max):"""
    
    response = get_client().chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": profile_prompt}],
        max_tokens=100,  # 3-4 bullet points max
        temperature=0.3
    )
    
    return response.choices[0].message.content.strip()


def format_memory_context(profile: Optional[str], summaries: List[dict]) -> str:
    """
    Format memory into a context string for injection into conversations.
    
    Args:
        profile: User profile insights
        summaries: List of recent session summaries
    
    Returns:
        Formatted memory context
    """
    parts = []
    
    if profile:
        parts.append(f"User Profile:\n{profile}")
    
    if summaries:
        parts.append("\nRecent Conversations:")
        for i, summary in enumerate(summaries, 1):
            time_ago = _format_time_ago(summary["created_at"])
            parts.append(f"{i}. [{time_ago}] {summary['content']}")
    
    return "\n".join(parts) if parts else ""


def _format_time_ago(dt: datetime) -> str:
    """Format datetime as 'X days ago' or 'X hours ago'."""
    from datetime import datetime, timezone
    
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    
    delta = now - dt
    
    if delta.days > 0:
        return f"{delta.days} day{'s' if delta.days > 1 else ''} ago"
    elif delta.seconds >= 3600:
        hours = delta.seconds // 3600
        return f"{hours} hour{'s' if hours > 1 else ''} ago"
    else:
        return "today"
