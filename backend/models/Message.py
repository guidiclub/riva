from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid

class FileAttachment(BaseModel):
    fileName: str
    fileSize: int
    fileType: str
    filePath: str

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    roomId: str
    userEmail: str
    userName: str
    message: str
    messageType: str = "text"  # text, system, file
    files: List[FileAttachment] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class MessageService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection = db.messages

    async def send_message(self, room_id: str, user_email: str, user_name: str, 
                         message_content: str, message_type: str = "text", 
                         files: List[FileAttachment] = None) -> Message:
        """Send a message to a room"""
        message = Message(
            roomId=room_id,
            userEmail=user_email,
            userName=user_name,
            message=message_content,
            messageType=message_type,
            files=files or []
        )
        
        message_dict = message.dict(by_alias=True)
        result = await self.collection.insert_one(message_dict)
        message.id = str(result.inserted_id)
        
        return message

    async def get_messages(self, room_id: str, limit: int = 50, offset: int = 0) -> List[Message]:
        """Get messages for a room"""
        messages_cursor = self.collection.find(
            {"roomId": room_id}
        ).sort("timestamp", 1).skip(offset).limit(limit)
        
        messages = []
        async for message_doc in messages_cursor:
            messages.append(Message(**message_doc))
        
        return messages

    async def get_message_count(self, room_id: str) -> int:
        """Get total message count for a room"""
        return await self.collection.count_documents({"roomId": room_id})

    async def send_system_message(self, room_id: str, message_content: str) -> Message:
        """Send a system message"""
        return await self.send_message(
            room_id=room_id,
            user_email="system",
            user_name="System",
            message_content=message_content,
            message_type="system"
        )

    async def send_file_message(self, room_id: str, user_email: str, user_name: str,
                               message_content: str, files: List[FileAttachment]) -> Message:
        """Send a message with file attachments"""
        return await self.send_message(
            room_id=room_id,
            user_email=user_email,
            user_name=user_name,
            message_content=message_content,
            message_type="file",
            files=files
        )