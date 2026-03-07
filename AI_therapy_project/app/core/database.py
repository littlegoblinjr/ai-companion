
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings
from sqlalchemy.engine import make_url



url = make_url(settings.DATABASE_URL)
print("DB URL:", settings.DATABASE_URL)
print("Parsed host:", url.host)
print("Parsed user:", url.username)
print("Parsed database:", url.database)
Base = declarative_base()




engine = create_async_engine(
    settings.DATABASE_URL,
    echo=True,
    future=True,
    connect_args={
        "prepared_statement_cache_size": 0,  # Required for Neon/PgBouncer transaction-mode pooler
    },
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_ = AsyncSession,
    expire_on_commit = False,
)


    
    
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session


"""if __name__ == "__main__":
    import asyncio
    async def test_connection():
        async with engine.begin() as conn:
            print("✅ Supabase connected!")
            await conn.run_sync(Base.metadata.create_all)
            print("✅ Tables created!")
            
            
    asyncio.run(test_connection())"""