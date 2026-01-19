from sqlalchemy import Column, Integer, DateTime, ForeignKey, String, Text

from sqlalchemy.sql import func

from app.core.database import Base


class Messages(Base):
    
    __tablename__ = "messages"
    id = Column(Integer, primary_key = True, index = True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete = "CASCADE"))
    role = Column(String, nullable = False)
    content = Column(Text, nullable = False)
    created_at = Column(DateTime(timezone = True), server_default = func.now())