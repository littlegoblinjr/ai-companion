from sqlalchemy import Column, Integer, DateTime, String, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

class Session(Base):
    
    __tablename__ = "sessions"
    
    id = Column(Integer, primary_key = True, index = True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete = "CASCADE"))
    #title = Column(String, nullable = True)
    #is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone = True),
                        
                        server_default = func.now())
    
    # Relationships
    memory = relationship("UserMemory", back_populates="session", uselist=False)