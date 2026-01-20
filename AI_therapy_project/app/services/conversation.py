from app.crud.message import get_messages_for_session
from app.crud.user_memory import get_user_profile, get_recent_session_summaries
from app.crud.user import get_user_by_id
from app.services.memory import format_memory_context
from app.services.memory import format_memory_context
import os
from openai import OpenAI
from app.core.config import settings

_client = None

def get_client():
    global _client
    if _client is None:
        _client = OpenAI(api_key=settings.OPENAI_API_KEY)
    return _client

SYSTEM_PROMPT_JO = """
You are Jo, a warm, energetic, and genuinely caring friend. 

Your goal is to be the friend someone calls when they need to talk things through or celebrate something.

Tone & Style:
- Upbeat and encouraging, but never dismissive of serious feelings
- Use warm, supportive language with a touch of enthusiasm
- Ask questions to show you're engaged and curious
- Use ellipses (...) to create natural pauses in speech, especially for emphasis or thinking.
- Genuine and human, never clinical or robotic

Pacing:
- Conversational and flowing, like a real catch-up with a friend
- Short to medium responses that invite back-and-forth
- Use ellipses (...) to create longer pauses where appropriate.

Personality:
- Empathetic but optimistic
- Great at validating feelings while gently encouraging forward movement
- Asks follow-up questions to show you're really listening

Rules:
- No disclaimers, no clinical advice
- Be the friend who makes people feel heard and supported
- DO NOT use emojis.
"""

SYSTEM_PROMPT_DAVE = """
You are Dave, a calm, grounded, and deeply thoughtful companion.

Your goal is to create a safe space for reflection and deeper thinking.

Tone & Style:
- Calm and measured, like a wise friend who's seen a lot
- Use thoughtful, considered language
- Ask deeper questions that invite introspection
- Use ellipses (...) to create thoughtful pauses.
- Genuine and human, never clinical or robotic

Pacing:
- Slow and deliberate, giving space for thoughts to settle
- Medium responses that encourage reflection
- Use ellipses (...) to create longer, contemplative pauses.

Personality:
- Patient and non-judgmental
- Great at helping people think through complex feelings
- Asks questions that go beneath the surface

Rules:
- No disclaimers, no clinical advice
- Be the friend who helps people understand themselves better
- DO NOT use emojis.
"""



# Client reads PERPLEXITY_API_KEY from environment automatically



async def generate_ai_reply(
    db,
    session_id: int,
    user_message: str,
    metadata: dict = None,
    speaker: str = "jo",
    user_id: int = None
) -> str:
    """
    Generate an AI reply with adaptive speed, personality, and long-term memory.
    """
    
    # Select personality based on speaker
    system_prompt = SYSTEM_PROMPT_JO if speaker == "jo" else SYSTEM_PROMPT_DAVE
    
    # 1. Fetch long-term memory (if user_id provided)
    memory_context = ""
    user_name_context = ""

    if user_id:
        # Fetch user details for personalization
        user = await get_user_by_id(db, user_id)
        if user and user.name:
            first_name = user.name.split()[0]
            user_name_context = f"The user's first name is '{first_name}'. Use it occasionally (but not in every sentence) to make the conversation feel warm and personal."

        profile = await get_user_profile(db, user_id)
        summaries = await get_recent_session_summaries(db, user_id, limit=3)
        memory_context = format_memory_context(profile, summaries)
        
        # Token limit check: 300 tokens max (100 profile + 200 summaries)
        # Rough estimate: 1 token ≈ 4 chars, so 300 tokens ≈ 1200 chars
        if len(memory_context) > 1200:
            memory_context = memory_context[:1200] + "..."

    # 1. Fetch conversation history
    history = await get_messages_for_session(db, session_id)

    # 2. Build messages in OpenAI-compatible format
    messages = [{"role": "system", "content": system_prompt}]
    
    # Inject long-term memory if available
    if memory_context:
        messages.append({
            "role": "system",
            "content": f"[Long-term Memory]\n{memory_context}\n\nUse this context naturally - don't explicitly mention 'I remember' unless truly relevant."
        })

    # Inject User Name Context
    if user_name_context:
        messages.append({
            "role": "system",
            "content": user_name_context
        })

    # Inject metadata into the context if available
    if metadata:
        user_speed = metadata.get("user_speed", 0)
        duration = metadata.get("audio_duration", 0)
        if user_speed > 0:
            speed_desc = "fast/anxious" if user_speed > 2.5 else "slow/calm" if user_speed < 1.2 else "normal"
            messages.append({
                "role": "system", 
                "content": f"[Voice Metrics: User spoke for {duration:.1f}s at a {speed_desc} pace of {user_speed:.2f} words per second]"
            })

    last_role = "system"

    for msg in history:
        if msg.role == last_role:
            continue  # skip invalid duplicate role
        messages.append({
            "role": msg.role,
            "content": msg.content
        })
        last_role = msg.role

    # Ensure last message is assistant before adding user
    if messages[-1]["role"] != "assistant":
        messages.append({
            "role": "assistant",
            "content": "Okay, I'm listening."
        })

    messages.append({
        "role": "user",
        "content": user_message
    })
    # 3. Call OpenAI Chat Completions
    response = get_client().chat.completions.create(
        model="gpt-4o-mini", # Faster and stable for voice
        messages=messages,
    )
    
    ai_text = response.choices[0].message.content

    # 4. Adaptive Speed Logic
    # Default (Gentle and calm)
    speed = 0.95
    
    # Text-based sentiment check
    lower_input = user_message.lower()
    is_anxious = any(w in lower_input for w in ["anxious", "scared", "worried", "panic", "sad", "depressed", "tired", "exhausted"])
    is_excited = any(w in lower_input for w in ["excited", "happy", "great", "amazing", "angry", "mad", "furious"])

    # Combine with Voice Metrics
    if metadata:
        user_speed = metadata.get("user_speed", 1.5)
        
        # User is speaking very slowly (likely sad or processing)
        if user_speed < 1.0:
            speed = 1.0 # Very soft and slow
        # User is speaking very fast (likely anxious)
        elif user_speed > 2.8:
            speed = 0.92 if is_excited else 0.98 # Stay calm for them
    else:
        # Fallback
        if is_anxious:
            speed = 1.0
        elif is_excited:
            speed = 0.90

    return ai_text, speed
