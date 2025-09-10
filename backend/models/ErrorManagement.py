from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid

class ErrorConfig(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    errorType: str  # microphone, ai_translation, camera, etc.
    title: str
    message: str
    leftButtonText: str = "Learn more"
    rightButtonText: str = "Download now"
    isGlobal: bool = False  # True for room-wide errors
    isActive: bool = True
    roomId: Optional[str] = None  # Specific room or None for all rooms
    createdAt: datetime = Field(default_factory=datetime.utcnow)
    updatedAt: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class ErrorTrigger(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    roomId: str
    errorType: str
    triggerTime: datetime = Field(default_factory=datetime.utcnow)
    triggeredBy: str  # email
    participants: list = []  # List of participants affected
    resolved: bool = False
    resolvedAt: Optional[datetime] = None

    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class ErrorManagementService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.error_configs = db.error_configs
        self.error_triggers = db.error_triggers

    async def create_error_config(self, error_type: str, title: str, message: str,
                                 left_button: str = "Learn more", 
                                 right_button: str = "Download now",
                                 is_global: bool = False, 
                                 room_id: Optional[str] = None) -> ErrorConfig:
        """Create or update error configuration"""
        error_config = ErrorConfig(
            errorType=error_type,
            title=title,
            message=message,
            leftButtonText=left_button,
            rightButtonText=right_button,
            isGlobal=is_global,
            roomId=room_id
        )
        
        # Check if config already exists
        existing = await self.error_configs.find_one({
            "errorType": error_type,
            "roomId": room_id
        })
        
        if existing:
            # Update existing
            await self.error_configs.update_one(
                {"_id": existing["_id"]},
                {"$set": {
                    "title": title,
                    "message": message,
                    "leftButtonText": left_button,
                    "rightButtonText": right_button,
                    "isGlobal": is_global,
                    "updatedAt": datetime.utcnow()
                }}
            )
            error_config.id = existing["_id"]
        else:
            # Create new
            config_dict = error_config.dict(by_alias=True)
            result = await self.error_configs.insert_one(config_dict)
            error_config.id = str(result.inserted_id)
        
        return error_config

    async def get_error_configs(self, room_id: Optional[str] = None) -> list:
        """Get error configurations for a room"""
        query = {"isActive": True}
        if room_id:
            query["$or"] = [
                {"roomId": room_id},
                {"roomId": None}  # Global configs
            ]
        else:
            query["roomId"] = None
            
        configs = []
        async for config_doc in self.error_configs.find(query):
            configs.append(ErrorConfig(**config_doc))
        
        return configs

    async def trigger_error(self, room_id: str, error_type: str, 
                           triggered_by: str, participants: list = None) -> ErrorTrigger:
        """Trigger an error for a room"""
        error_trigger = ErrorTrigger(
            roomId=room_id,
            errorType=error_type,
            triggeredBy=triggered_by,
            participants=participants or []
        )
        
        trigger_dict = error_trigger.dict(by_alias=True)
        result = await self.error_triggers.insert_one(trigger_dict)
        error_trigger.id = str(result.inserted_id)
        
        return error_trigger

    async def resolve_error(self, trigger_id: str) -> bool:
        """Mark error as resolved"""
        result = await self.error_triggers.update_one(
            {"_id": trigger_id},
            {
                "$set": {
                    "resolved": True,
                    "resolvedAt": datetime.utcnow()
                }
            }
        )
        return result.modified_count > 0

    async def get_active_errors(self, room_id: str) -> list:
        """Get active errors for a room"""
        errors = []
        async for error_doc in self.error_triggers.find({
            "roomId": room_id,
            "resolved": False
        }).sort("triggerTime", -1):
            errors.append(ErrorTrigger(**error_doc))
        
        return errors

    async def setup_default_errors(self):
        """Setup default error configurations"""
        default_errors = [
            {
                "errorType": "microphone_driver",
                "title": "Microphone Driver Issue",
                "message": "Your microphone doesn't work. Try to update your drivers for better audio performance.",
                "leftButtonText": "Dismiss",
                "rightButtonText": "Download now",
                "isGlobal": False
            },
            {
                "errorType": "microphone_global",
                "title": "Microphone Driver Update Required",
                "message": "Your microphone doesn't work. Try to update your drivers to continue participating in the meeting. This issue affects audio quality for all participants.",
                "leftButtonText": "Learn more",
                "rightButtonText": "Download now",
                "isGlobal": True
            },
            {
                "errorType": "ai_translation",
                "title": "AI Translation Drivers Required",
                "message": "To enable AI live translation features, you need to install the latest AI processing drivers for optimal performance. This will unlock real-time speech translation across 100+ languages.",
                "leftButtonText": "Learn More",
                "rightButtonText": "Download AI Drivers",
                "isGlobal": False
            }
        ]
        
        for error in default_errors:
            await self.create_error_config(**error)