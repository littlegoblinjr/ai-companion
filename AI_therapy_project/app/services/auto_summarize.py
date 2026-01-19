from app.crud.message import get_messages_for_session
from app.crud.user_memory import create_session_summary, update_user_profile, get_user_profile
from app.services.memory import generate_session_summary, extract_user_insights


async def auto_summarize_session(db, session_id: int, user_id: int):
    """
    Automatically summarize a session and update user profile.
    Called when a session ends (user logs out or navigates away).
    """
    # Get conversation history
    messages = await get_messages_for_session(db, session_id)
    
    # Need at least 4 messages (2 exchanges) to summarize
    if len(messages) < 4:
        print(f"Session {session_id} too short to summarize ({len(messages)} messages)")
        return
    
    # Convert to dict format
    message_dicts = [{"role": msg.role, "content": msg.content} for msg in messages]
    
    # Generate summary
    print(f"🧠 Auto-summarizing session {session_id}...")
    summary = await generate_session_summary(message_dicts)
    await create_session_summary(db, user_id, session_id, summary)
    print(f"✅ Session summary created: {summary[:50]}...")
    
    # Update user profile
    current_profile = await get_user_profile(db, user_id)
    updated_profile = await extract_user_insights(message_dicts, current_profile)
    await update_user_profile(db, user_id, updated_profile)
    print(f"✅ User profile updated")
