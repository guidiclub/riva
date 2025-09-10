from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid

class UserPreferences(BaseModel):
    theme: str = "light"  # light, dark
    defaultMicDevice: Optional[str] = None
    notifications: bool = True
    nickname: Optional[str] = None 

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    email: str
    name: str
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    lastActive: datetime = Field(default_factory=datetime.utcnow)
    createdAt: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class UserService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection = db.users

    async def get_or_create_user(self, email: str, name: str) -> User:
        """Get existing user or create new one"""
        user_doc = await self.collection.find_one({"email": email})
        
        if user_doc:
            # Update last active
            await self.collection.update_one(
                {"email": email},
                {"$set": {"lastActive": datetime.utcnow()}}
            )
            return User(**user_doc)
        
        # Create new user
        user = User(email=email, name=name)
        user_dict = user.dict(by_alias=True)
        result = await self.collection.insert_one(user_dict)
        user.id = str(result.inserted_id)
        
        return user

    async def update_preferences(self, email: str, preferences: Dict[str, Any]) -> Optional[User]:
        """Update user preferences"""
        # Validate preferences
        try:
            pref_obj = UserPreferences(**preferences)
        except Exception:
            return None
            
        result = await self.collection.update_one(
            {"email": email},
            {
                "$set": {
                    "preferences": pref_obj.dict(),
                    "lastActive": datetime.utcnow()
                }
            }
        )
        
        if result.modified_count > 0:
            user_doc = await self.collection.find_one({"email": email})
            return User(**user_doc) if user_doc else None
        
        return None

    async def get_preferences(self, email: str) -> Optional[UserPreferences]:
        """Get user preferences"""
        user_doc = await self.collection.find_one(
            {"email": email}, 
            {"preferences": 1}
        )
        
        if user_doc and "preferences" in user_doc:
            return UserPreferences(**user_doc["preferences"])
        
        return UserPreferences()  # Return default preferences

    async def get_user(self, email: str) -> Optional[User]:
        """Get user by email"""
        user_doc = await self.collection.find_one({"email": email})
        return User(**user_doc) if user_doc else None