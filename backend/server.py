from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, Form, Request
import re
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import sqlite3
import uuid
import aiohttp

# Load environment
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'livatalk')]

# Bot SQLite path and Telegram API
BOT_DB_PATH = os.environ.get('DATABASE_FILE', 'livatalk_bot.db')
BOT_TOKEN = os.environ.get('BOT_TOKEN')
TELEGRAM_API_URL = f"https://api.telegram.org/bot{BOT_TOKEN}"

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Pydantic Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    email: str
    name: str
    telegram_id: Optional[int] = None
    is_admin: bool = False
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    nickname: Optional[str] = None
    twitter_link: Optional[str] = None
    linkedin_link: Optional[str] = None
    preferences: Dict[str, Any] = {}
    last_active: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}

class Participant(BaseModel):
    email: str
    name: str
    joined_at: datetime = Field(default_factory=datetime.utcnow)
    nickname: Optional[str] = None
    is_video_on: bool = False
    is_audio_on: bool = False
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    twitter_link: Optional[str] = None
    linkedin_link: Optional[str] = None
    telegram_id: Optional[int] = None
    is_admin: bool = False
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    os: Optional[str] = None
    browser: Optional[str] = None

class Room(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    room_id: str
    name: Optional[str] = None
    created_by: str
    participants: List[Participant] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}

class Message(BaseModel):
    message_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    user_email: str
    user_name: str
    message: str
    message_type: str = "text"
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_encoders = {datetime: lambda v: v.isoformat()}

class ErrorConfig(BaseModel):
    error_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    error_type: str
    title: str
    message: str
    actions: List[Dict[str, str]] = []
    scope: str = "room"
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_encoders = {datetime: lambda v: v.isoformat()}

class CustomError(BaseModel):
    errorId: int
    type: str = "custom"
    title: str
    message: str
    actions: List[Dict[str, str]]
    roomId: str
    triggeredAt: str

class TriggerErrorRequest(BaseModel):
    roomId: str
    errorType: str
    errorId: Optional[int] = None
    participants: List[str] = []

# Helper function to parse User-Agent
def parse_user_agent(ua: str) -> tuple:
    os = "Unknown"
    browser = "Unknown"
    if re.search(r'Windows', ua): os = "Windows"
    elif re.search(r'Mac OS', ua): os = "Mac OS"
    elif re.search(r'Linux', ua): os = "Linux"
    elif re.search(r'Android', ua): os = "Android"
    elif re.search(r'iPhone|iPad|iPod', ua): os = "iOS"
    if re.search(r'Chrome', ua): browser = "Chrome"
    elif re.search(r'Firefox', ua): browser = "Firefox"
    elif re.search(r'Safari', ua) and not re.search(r'Chrome', ua): browser = "Safari"
    elif re.search(r'Edge', ua): browser = "Edge"
    elif re.search(r'Opera', ua): browser = "Opera"
    elif re.search(r'Trident', ua): browser = "Internet Explorer"
    return os, browser

# Function to send Telegram message
async def send_telegram_message(chat_id: int, text: str):
    async with aiohttp.ClientSession() as session:
        try:
            async with session.post(f"{TELEGRAM_API_URL}/sendMessage", json={
                "chat_id": chat_id,
                "text": text,
                "parse_mode": "HTML"
            }) as response:
                if response.status != 200:
                    logger.error(f"Failed to send Telegram message: {await response.text()}")
        except Exception as e:
            logger.error(f"Error sending Telegram message: {e}")

# Services
class UserService:
    def __init__(self, db):
        self.db = db

    async def get_or_create_user(self, email: str, name: str, telegram_id: Optional[int] = None, is_admin: bool = False):
        user_doc = await self.db.users.find_one({"email": email})
        if user_doc:
            updates = {"last_active": datetime.utcnow()}
            if telegram_id and not user_doc.get("telegram_id"):
                updates["telegram_id"] = telegram_id
            if is_admin:
                updates["is_admin"] = True
            await self.db.users.update_one({"email": email}, {"$set": updates})
            return user_doc
        user = User(email=email, name=name, telegram_id=telegram_id, is_admin=is_admin)
        await self.db.users.insert_one(user.dict(by_alias=True))
        return user.dict(by_alias=True)

    async def get_user(self, email: str):
        user_doc = await self.db.users.find_one({"email": email})
        return User(**user_doc) if user_doc else None

    async def update_profile(self, telegram_id: int, profile_data: Dict[str, Any]):
        updates = {k: v for k, v in profile_data.items() if k in ["bio", "avatar_url", "nickname", "twitter_link", "linkedin_link", "is_admin"]}
        updates["last_active"] = datetime.utcnow()
        result = await self.db.users.update_one(
            {"telegram_id": telegram_id},
            {"$set": updates}
        )
        if result.modified_count > 0:
            user_doc = await self.db.users.find_one({"telegram_id": telegram_id})
            return User(**user_doc)
        return None

    async def get_profile(self, telegram_id: int):
        user_doc = await self.db.users.find_one({"telegram_id": telegram_id})
        return User(**user_doc) if user_doc else None

class RoomService:
    def __init__(self, db):
        self.db = db

    async def create_room(self, room_id: str, user_email: str, user_name: str, data: Dict = None):
        existing = await self.db.rooms.find_one({"room_id": room_id})
        if existing:
            raise ValueError(f"Room {room_id} already exists")
        participant = Participant(
            email=user_email,
            name=user_name,
            nickname=data.get("nickname") if data else None,
            is_admin=True
        )
        room = Room(room_id=room_id, created_by=user_email, participants=[participant])
        await self.db.rooms.insert_one(room.dict(by_alias=True))
        logger.info(f"Room {room_id} created by {user_email}")
        return room

    async def join_room(self, room_id: str, user_email: str, user_name: str, data: Dict = None):
        room_doc = await self.db.rooms.find_one({"room_id": room_id})
        if not room_doc:
            return None
        existing_participant = next((p for p in room_doc["participants"] if p["email"] == user_email), None)
        ip = data.get("ip_address", "Unknown")
        ua = data.get("user_agent", "Unknown")
        os, browser = parse_user_agent(ua) if ua != "Unknown" else ("Unknown", "Unknown")
        if existing_participant:
            existing_participant["nickname"] = data.get("nickname") if data else None
            existing_participant["ip_address"] = ip
            existing_participant["user_agent"] = ua
            existing_participant["os"] = os
            existing_participant["browser"] = browser
        else:
            participant = Participant(
                email=user_email,
                name=user_name,
                nickname=data.get("nickname") if data else None,
                ip_address=ip,
                user_agent=ua,
                os=os,
                browser=browser
            )
            await self.db.rooms.update_one(
                {"room_id": room_id},
                {"$push": {"participants": participant.dict()}}
            )
        await self.db.rooms.update_one(
            {"room_id": room_id},
            {"$set": {"updated_at": datetime.utcnow()}}
        )
        # Notify admin (creator) via Telegram
        creator = await self.db.users.find_one({"email": room_doc["created_by"]})
        if creator and creator.get("telegram_id"):
            message = (
                f"📢 Новый пользователь в комнате <b>{room_id}</b>\n"
                f"👤 Имя: {user_name}\n"
                f"📧 Email: {user_email}\n"
                f"🌐 IP: {ip}\n"
                f"💻 ОС: {os}\n"
                f"🌐 Браузер: {browser}"
            )
            await send_telegram_message(creator["telegram_id"], message)
        updated_room = await self.db.rooms.find_one({"room_id": room_id})
        return Room(**updated_room)

    async def get_participants(self, room_id: str):
        room_doc = await self.db.rooms.find_one({"room_id": room_id})
        if not room_doc:
            return []
        return [Participant(**p) for p in room_doc.get("participants", [])]

class MessageService:
    def __init__(self, db):
        self.db = db

    async def send_message(self, room_id: str, user_email: str, user_name: str, message: str, message_type: str):
        msg = Message(
            room_id=room_id,
            user_email=user_email,
            user_name=user_name,
            message=message,
            message_type=message_type
        )
        await self.db.messages.insert_one(msg.dict(by_alias=True))
        return msg

    async def send_system_message(self, room_id: str, message: str):
        msg = Message(
            room_id=room_id,
            user_email="system",
            user_name="System",
            message=message,
            message_type="system"
        )
        await self.db.messages.insert_one(msg.dict(by_alias=True))
        return msg

    async def get_messages(self, room_id: str, limit: int = 50):
        cursor = self.db.messages.find({"room_id": room_id}).sort("timestamp", -1).limit(limit)
        messages = await cursor.to_list(length=limit)
        return [Message(**m) for m in reversed(messages)]

class ErrorManagementService:
    def __init__(self, db):
        self.db = db

    async def setup_default_errors(self):
        default_errors = [
            {"error_type": "connection_lost", "title": "Connection Lost", "message": "Connection lost. Please reconnect.", "actions": [], "scope": "room"},
            {"error_type": "mic_failure", "title": "Microphone Issue", "message": "Microphone not detected.", "actions": [], "scope": "room"}
        ]
        for error in default_errors:
            await self.db.error_configs.update_one(
                {"error_type": error["error_type"]},
                {"$set": error},
                upsert=True
            )

    async def trigger_error(self, room_id: str, error_type: str, triggered_by: str, participants: List[str]):
        trigger = {
            "trigger_id": str(uuid.uuid4()),
            "room_id": room_id,
            "error_type": error_type,
            "triggered_by": triggered_by,
            "participants": participants,
            "triggered_at": datetime.utcnow().isoformat()
        }
        await self.db.error_triggers.insert_one(trigger)
        return trigger

    async def get_active_errors(self, room_id: str):
        triggers = await self.db.error_triggers.find({"room_id": room_id}).to_list(length=100)
        errors = []
        for t in triggers:
            config = await self.db.error_configs.find_one({"error_type": t["error_type"]})
            if config:
                errors.append({
                    "trigger_id": t["trigger_id"],
                    "type": t["error_type"],
                    "title": config.get("title", "Error"),
                    "message": config.get("message", "An error occurred"),
                    "actions": config.get("actions", []),
                    "triggered_at": t["triggered_at"]
                })
        custom_errors = await self.db.custom_errors.find({"roomId": room_id}).to_list(length=100)
        for c in custom_errors:
            errors.append({
                "trigger_id": str(c["errorId"]),
                "type": "custom",
                "title": c["title"],
                "message": c["message"],
                "actions": c["actions"],
                "triggered_at": c["triggeredAt"]
            })
        return errors

# Initialize services
user_service = UserService(db)
room_service = RoomService(db)
message_service = MessageService(db)
error_service = ErrorManagementService(db)

app = FastAPI(title="LivaTalk API", version="1.0.0")
api_router = APIRouter(prefix="/api")

# Request Models
class CreateRoomRequest(BaseModel):
    roomId: str
    userEmail: str
    userName: str
    nickname: Optional[str] = None

class JoinRoomRequest(BaseModel):
    roomId: str
    userEmail: str
    userName: str
    nickname: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

class SendMessageRequest(BaseModel):
    roomId: str
    userEmail: str
    userName: str
    message: str
    messageType: str = "text"

class ProfileUpdateRequest(BaseModel):
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    nickname: Optional[str] = None
    twitter_link: Optional[str] = None
    linkedin_link: Optional[str] = None
    is_admin: Optional[bool] = None

# Endpoints
@api_router.post("/rooms/create")
async def create_room(request: CreateRoomRequest):
    try:
        conn = sqlite3.connect(BOT_DB_PATH)
        cursor = conn.cursor()
        user_id = request.userEmail.split('@')[0]
        cursor.execute("SELECT role FROM users WHERE user_id = ? OR username = ?",
                       (user_id, request.userEmail))
        result = cursor.fetchone()
        conn.close()
        if not result or result[0] not in ['worker', 'admin']:
            raise HTTPException(status_code=403, detail="Access denied: Insufficient permissions")

        room = await room_service.create_room(
            request.roomId,
            request.userEmail,
            request.userName,
            {"nickname": request.nickname}
        )
        await user_service.get_or_create_user(
            request.userEmail,
            request.userName,
            telegram_id=int(user_id) if user_id.isdigit() else None,
            is_admin=(result[0] == 'admin')
        )
        await message_service.send_system_message(request.roomId, "Welcome to LivaTalk workspace!")
        return {"success": True, "room": {"roomId": room.room_id, "participants": [p.dict() for p in room.participants]}}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Create room error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.post("/rooms/join")
async def join_room(body: JoinRoomRequest, request: Request):
    try:
        ip = request.client.host
        ua = request.headers.get('user-agent', 'Unknown')
        os, browser = parse_user_agent(ua)
        logger.info(f"User joining room {body.roomId}: IP={ip}, UA={ua}, OS={os}, Browser={browser}")
        
        room = await room_service.join_room(
            body.roomId,
            body.userEmail,
            body.userName,
            {
                "nickname": body.nickname,
                "ip_address": ip,
                "user_agent": ua
            }
        )
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        messages = await message_service.get_messages(body.roomId, limit=50)
        user_id = body.userEmail.split('@')[0]
        await user_service.get_or_create_user(
            body.userEmail,
            body.userName,
            telegram_id=int(user_id) if user_id.isdigit() else None
        )
        return {"success": True, "room": room.dict(), "messages": [m.dict() for m in messages]}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Join room error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.get("/rooms/{room_id}/participants")
async def get_participants(room_id: str):
    try:
        participants = await room_service.get_participants(room_id)
        enriched = []
        for p in participants:
            user = await user_service.get_user(p.email)
            if user:
                p.bio = user.bio
                p.avatar_url = user.avatar_url
                p.twitter_link = user.twitter_link
                p.linkedin_link = user.linkedin_link
                p.telegram_id = user.telegram_id
                p.is_admin = user.is_admin
            enriched.append(p.dict())
        return {"success": True, "participants": enriched}
    except Exception as e:
        logger.error(f"Get participants error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.post("/messages/send")
async def send_message(request: SendMessageRequest):
    try:
        msg = await message_service.send_message(
            request.roomId,
            request.userEmail,
            request.userName,
            request.message,
            request.messageType
        )
        return {"success": True, "message": msg.dict()}
    except Exception as e:
        logger.error(f"Send message error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.get("/messages/{room_id}")
async def get_messages(room_id: str, limit: int = 50):
    try:
        messages = await message_service.get_messages(room_id, limit)
        return {"success": True, "messages": [m.dict() for m in messages]}
    except Exception as e:
        logger.error(f"Get messages error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.put("/users/{telegram_id}/profile")
async def update_profile(telegram_id: int, request: ProfileUpdateRequest):
    try:
        profile_data = request.dict(exclude_unset=True)
        user = await user_service.update_profile(telegram_id, profile_data)
        if user:
            return {"success": True, "user": user.dict()}
        raise HTTPException(status_code=404, detail="User not found")
    except Exception as e:
        logger.error(f"Update profile error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.get("/users/{telegram_id}/profile")
async def get_profile(telegram_id: int):
    try:
        user = await user_service.get_profile(telegram_id)
        if user:
            return {"success": True, "user": user.dict()}
        raise HTTPException(status_code=404, detail="User not found")
    except Exception as e:
        logger.error(f"Get profile error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.post("/errors/trigger")
async def trigger_error(request: TriggerErrorRequest):
    try:
        if request.errorId:
            conn = sqlite3.connect(BOT_DB_PATH)
            cursor = conn.cursor()
            cursor.execute("""
                SELECT title, message, learn_more_url, download_now_url, created_by
                FROM custom_errors WHERE error_id = ?
            """, (request.errorId,))
            row = cursor.fetchone()
            conn.close()
            if row:
                custom_error = CustomError(
                    errorId=request.errorId,
                    title=row[0],
                    message=row[1],
                    actions=[
                        {"text": "Learn more", "url": row[2]},
                        {"text": "Download Now", "url": row[3]}
                    ],
                    roomId=request.roomId,
                    triggeredAt=datetime.utcnow().isoformat()
                )
                await db.custom_errors.insert_one(custom_error.dict())
                await error_service.trigger_error(
                    request.roomId,
                    "custom",
                    str(row[4]),
                    request.participants
                )
                return {"success": True, "triggered": True, "error": custom_error.dict()}
            else:
                raise HTTPException(status_code=404, detail="Custom error not found")

        await error_service.trigger_error(
            request.roomId,
            request.errorType,
            "system",
            request.participants
        )
        return {"success": True, "triggered": True}
    except Exception as e:
        logger.error(f"Trigger error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@api_router.get("/errors/active/{room_id}")
async def get_active_errors(room_id: str):
    try:
        errors = await error_service.get_active_errors(room_id)
        return {"success": True, "errors": errors}
    except Exception as e:
        logger.error(f"Get active errors error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["http://localhost:3000", "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await error_service.setup_default_errors()
    logger.info("LivaTalk API started")

@app.on_event("shutdown")
async def shutdown():
    client.close()
    logger.info("LivaTalk API stopped")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=True)