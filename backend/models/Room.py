from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid
import logging

logger = logging.getLogger(__name__)

class Participant(BaseModel):
    email: str
    name: str
    joinedAt: datetime = Field(default_factory=datetime.utcnow)
    nickname: str  # Required
    bio: Optional[str] = None  # NEW: From profile
    avatar_url: Optional[str] = None  # NEW
    twitter_link: Optional[str] = None  # NEW
    linkedin_link: Optional[str] = None  # NEW
    isVideoOn: bool = False
    isAudioOn: bool = False
    is_admin: bool = False  # NEW: For creator

class RoomSettings(BaseModel):
    maxParticipants: int = 50
    isRecording: bool = False
    aiTranslationEnabled: bool = False

class Room(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    roomId: str
    name: Optional[str] = None
    createdBy: str  # email
    participants: List[Participant] = []
    settings: RoomSettings = Field(default_factory=RoomSettings)
    createdAt: datetime = Field(default_factory=datetime.utcnow)
    updatedAt: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class RoomService:
    def __init__(self, db):
        self.db = db
        self.rooms_collection = db.rooms  # FIXED: Correct collection
    
    async def create_room(self, room_id: str, user_email: str, user_name: str, data: dict = None):
        """Create a new room with the initial participant"""
        try:
            if not data or 'nickname' not in data or not data['nickname'].strip():
                raise ValueError("Nickname is required to create a room")
            
            # Check if room already exists
            existing_room = await self.rooms_collection.find_one({"roomId": room_id})
            if existing_room:
                raise ValueError(f"Room {room_id} already exists")
            
            # Create new participant with nickname and admin
            participant = Participant(
                email=user_email,
                name=user_name,
                nickname=data['nickname'].strip(),
                is_admin=True,  # Creator is admin
                joinedAt=datetime.utcnow()
            )
            
            # Create new room
            room = Room(
                roomId=room_id,
                createdBy=user_email,
                participants=[participant]
            )
            
            # Save to database
            await self.rooms_collection.insert_one(room.dict(by_alias=True))
            logger.info(f"Room {room_id} created by {user_email}")
            
            return room
            
        except Exception as e:
            logger.error(f"Error creating room {room_id}: {str(e)}")
            raise

    async def join_room(self, room_id: str, user_email: str, user_name: str, data: dict = None):
        """Join an existing room"""
        if not data or 'nickname' not in data or not data['nickname'].strip():
            raise ValueError("Nickname is required to join a room")
        
        # Find the room
        room_data = await self.rooms_collection.find_one({"roomId": room_id})
        if not room_data:
            return None
        
        room = Room(**room_data)
        
        # Check if user is already in the room
        existing_participant = next((p for p in room.participants if p.email == user_email), None)
        
        if existing_participant:
            # Update existing
            existing_participant.nickname = data['nickname'].strip()
            existing_participant.joinedAt = datetime.utcnow()
        else:
            # Add new participant
            participant = Participant(
                email=user_email,
                name=user_name,
                nickname=data['nickname'].strip(),
                joinedAt=datetime.utcnow()
            )   
            room.participants.append(participant)
        
        # Update room
        room.updatedAt = datetime.utcnow()
        await self.rooms_collection.update_one(
            {"roomId": room_id},
            {"$set": room.dict(by_alias=True)}
        )
        
        logger.info(f"User {user_email} joined room {room_id}")
        return room

    async def leave_room(self, room_id: str, user_email: str) -> bool:
        """Leave a room"""
        result = await self.rooms_collection.update_one(  # FIXED: rooms_collection
            {"roomId": room_id},
            {
                "$pull": {"participants": {"email": user_email}},
                "$set": {"updatedAt": datetime.utcnow()}
            }
        )
        if result.modified_count > 0:
            logger.info(f"User {user_email} left room {room_id}")
        return result.modified_count > 0

    async def get_room(self, room_id: str) -> Optional[Room]:
        """Get room by ID"""
        room_doc = await self.rooms_collection.find_one({"roomId": room_id})
        return Room(**room_doc) if room_doc else None

    async def get_participants(self, room_id: str) -> List[Participant]:
        """Get room participants — now includes profile fields"""
        room_doc = await self.rooms_collection.find_one(
            {"roomId": room_id},
            {"participants": 1}
        )
        if not room_doc:
            return []
        
        return [Participant(**p) for p in room_doc.get("participants", [])]

    async def update_participant_status(self, room_id: str, user_email: str,
                                      is_video_on: Optional[bool] = None, 
                                      is_audio_on: Optional[bool] = None) -> bool:
        """Update participant video/audio status"""
        update_fields = {}
        if is_video_on is not None:
            update_fields["participants.$.isVideoOn"] = is_video_on
        if is_audio_on is not None:
            update_fields["participants.$.isAudioOn"] = is_audio_on
        
        if not update_fields:
            return False
        
        update_fields["updatedAt"] = datetime.utcnow()
        
        result = await self.rooms_collection.update_one(  # FIXED
            {"roomId": room_id, "participants.email": user_email},
            {"$set": update_fields}
        )
        if result.modified_count > 0:
            logger.info(f"Updated status for {user_email} in room {room_id}: video={is_video_on}, audio={is_audio_on}")
        return result.modified_count > 0