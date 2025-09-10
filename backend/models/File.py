from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
import uuid
import os

class File(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    fileName: str  # Generated unique filename
    originalName: str  # Original filename from upload
    fileSize: int
    fileType: str
    filePath: str
    uploadedBy: str  # email
    roomId: str
    uploadedAt: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class FileService:
    def __init__(self, db: AsyncIOMotorDatabase, upload_dir: str = "/app/uploads"):
        self.db = db
        self.collection = db.files
        self.upload_dir = upload_dir
        
        # Create upload directory if it doesn't exist
        os.makedirs(upload_dir, exist_ok=True)

    async def save_file(self, original_name: str, file_size: int, file_type: str,
                       uploaded_by: str, room_id: str, file_content: bytes) -> File:
        """Save uploaded file"""
        # Generate unique filename
        file_extension = os.path.splitext(original_name)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(self.upload_dir, unique_filename)
        
        # Save file to disk
        with open(file_path, "wb") as f:
            f.write(file_content)

        # Save file metadata to database
        file_obj = File(
            fileName=unique_filename,
            originalName=original_name,
            fileSize=file_size,
            fileType=file_type,
            filePath=file_path,
            uploadedBy=uploaded_by,
            roomId=room_id
        )
        
        file_dict = file_obj.dict(by_alias=True)
        result = await self.collection.insert_one(file_dict)
        file_obj.id = str(result.inserted_id)
        
        return file_obj

    async def get_file(self, file_id: str) -> Optional[File]:
        """Get file by ID"""
        file_doc = await self.collection.find_one({"_id": file_id})
        return File(**file_doc) if file_doc else None

    async def get_room_files(self, room_id: str) -> list:
        """Get all files for a room"""
        files_cursor = self.collection.find({"roomId": room_id}).sort("uploadedAt", -1)
        
        files = []
        async for file_doc in files_cursor:
            files.append(File(**file_doc))
        
        return files

    async def delete_file(self, file_id: str) -> bool:
        """Delete file from database and disk"""
        file_doc = await self.collection.find_one({"_id": file_id})
        if not file_doc:
            return False

        # Delete from disk
        file_path = file_doc.get("filePath")
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass  # File might already be deleted

        # Delete from database
        result = await self.collection.delete_one({"_id": file_id})
        return result.deleted_count > 0

    def get_file_path(self, filename: str) -> str:
        """Get full file path"""
        return os.path.join(self.upload_dir, filename)