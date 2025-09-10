import asyncio
import logging
import os
import sqlite3
import uuid
import secrets
import re
from datetime import datetime
from typing import Dict, Any, Optional
from aiogram import Bot, Dispatcher, Router
from aiogram.filters import Command, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import Message, CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, BotCommand
from dotenv import load_dotenv
import aiohttp

# Load environment
load_dotenv()
BOT_TOKEN = os.getenv('BOT_TOKEN')
LIVATALK_API_URL = os.getenv('LIVATALK_API_URL', 'http://localhost:8001/api')
DATABASE_FILE = os.getenv('DATABASE_FILE', 'livatalk_bot.db')

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

if not BOT_TOKEN or BOT_TOKEN == 'YOUR_BOT_TOKEN_HERE':
    logger.error("BOT_TOKEN not set! Get it from @BotFather")
    exit(1)

# Bot setup
bot = Bot(token=BOT_TOKEN)
storage = MemoryStorage()
dp = Dispatcher(storage=storage)
router = Router()

# FSM States
class ErrorStates(StatesGroup):
    waiting_for_error_title = State()
    waiting_for_error_message = State()
    waiting_for_learn_more_url = State()
    waiting_for_download_now_url = State()
    waiting_for_room_id = State()

class AccessStates(StatesGroup):
    waiting_for_code = State()
    waiting_for_admin_id = State()

class CreateRoomStates(StatesGroup):
    waiting_for_room_name = State()

class ProfileStates(StatesGroup):
    waiting_bio = State()
    waiting_avatar = State()
    waiting_nickname = State()
    waiting_twitter = State()
    waiting_linkedin = State()

# Database
class Database:
    def __init__(self, db_file: str):
        self.db_file = db_file
        self.init_db()

    def init_db(self):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id INTEGER PRIMARY KEY,
                    username TEXT,
                    first_name TEXT,
                    last_name TEXT,
                    role TEXT DEFAULT 'pending',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS user_rooms (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    room_id TEXT,
                    room_name TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (user_id)
                )
            """)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS access_codes (
                    code TEXT PRIMARY KEY,
                    used INTEGER DEFAULT 0,
                    created_by INTEGER,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS profiles (
                    user_id INTEGER PRIMARY KEY,
                    bio TEXT,
                    avatar_url TEXT,
                    nickname TEXT,
                    twitter_link TEXT,
                    linkedin_link TEXT,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (user_id)
                )
            """)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS custom_errors (
                    error_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT,
                    message TEXT,
                    learn_more_url TEXT,
                    download_now_url TEXT,
                    created_by INTEGER,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            cursor.execute("""
                INSERT OR REPLACE INTO users (user_id, username, role)
                VALUES (?, ?, 'admin')
            """, (8379855928, '@trazodon150mg'))
            conn.commit()

    def add_user(self, user_id: int, username: str = None, first_name: str = None, last_name: str = None):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO users (user_id, username, first_name, last_name, role)
                VALUES (?, ?, ?, ?, 'pending')
            """, (user_id, username, first_name, last_name))
            conn.commit()

    def get_user_role(self, user_id: int) -> str:
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT role FROM users WHERE user_id = ?", (user_id,))
            result = cursor.fetchone()
            return result[0] if result else 'pending'

    def set_user_role(self, user_id: int, role: str):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE users SET role = ? WHERE user_id = ?", (role, user_id))
            conn.commit()

    def get_user_rooms(self, user_id: int):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT room_id, room_name, created_at FROM user_rooms
                WHERE user_id = ? ORDER BY created_at DESC
            """, (user_id,))
            return cursor.fetchall()

    def add_user_room(self, user_id: int, room_id: str, room_name: str):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO user_rooms (user_id, room_id, room_name)
                VALUES (?, ?, ?)
            """, (user_id, room_id, room_name))
            conn.commit()

    def generate_code(self, created_by: int) -> str:
        code = secrets.token_urlsafe(8)
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO access_codes (code, used, created_by)
                VALUES (?, 0, ?)
            """, (code, created_by))
            conn.commit()
        return code

    def validate_code(self, code: str, user_id: int) -> bool:
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT used FROM access_codes WHERE code = ?", (code,))
            result = cursor.fetchone()
            if result and not result[0]:
                cursor.execute("UPDATE access_codes SET used = 1 WHERE code = ?", (code,))
                self.set_user_role(user_id, 'worker')
                conn.commit()
                return True
        return False

    def get_profile(self, user_id: int) -> Optional[Dict]:
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT bio, avatar_url, nickname, twitter_link, linkedin_link
                FROM profiles WHERE user_id = ?
            """, (user_id,))
            row = cursor.fetchone()
            if row:
                return {
                    'bio': row[0],
                    'avatar_url': row[1],
                    'nickname': row[2],
                    'twitter_link': row[3],
                    'linkedin_link': row[4]
                }
            return None

    def update_profile(self, user_id: int, updates: Dict[str, Any]):
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            for key, value in updates.items():
                if key in ['bio', 'avatar_url', 'nickname', 'twitter_link', 'linkedin_link']:
                    cursor.execute(f"""
                        INSERT OR REPLACE INTO profiles (user_id, {key}, updated_at)
                        VALUES (?, ?, CURRENT_TIMESTAMP)
                    """, (user_id, value))
            conn.commit()

    def add_custom_error(self, user_id: int, title: str, message: str, learn_more_url: str, download_now_url: str) -> int:
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO custom_errors (title, message, learn_more_url, download_now_url, created_by)
                VALUES (?, ?, ?, ?, ?)
            """, (title, message, learn_more_url, download_now_url, user_id))
            error_id = cursor.lastrowid
            conn.commit()
        return error_id

    def get_custom_error(self, error_id: int) -> Optional[Dict]:
        with sqlite3.connect(self.db_file) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT title, message, learn_more_url, download_now_url
                FROM custom_errors WHERE error_id = ?
            """, (error_id,))
            row = cursor.fetchone()
            if row:
                return {
                    'title': row[0],
                    'message': row[1],
                    'learn_more_url': row[2],
                    'download_now_url': row[3]
                }
            return None

# API Client
class LivaTalkAPI:
    def __init__(self, base_url: str):
        self.base_url = base_url

    async def create_room(self, room_id: str, user_email: str, user_name: str, telegram_id: int) -> Dict[str, Any]:
        async with aiohttp.ClientSession() as session:
            try:
                async with session.post(f"{self.base_url}/rooms/create", json={
                    "roomId": room_id,
                    "userEmail": user_email,
                    "userName": user_name,
                    "nickname": user_name
                }) as response:
                    if response.status == 200:
                        return await response.json()
                    else:
                        logger.error(f"Error creating room: {response.status}")
                        return None
            except Exception as e:
                logger.error(f"API error creating room: {e}")
                return None

    async def set_admin(self, telegram_id: int, user_email: str):
        async with aiohttp.ClientSession() as session:
            try:
                async with session.put(f"{self.base_url}/users/{telegram_id}/profile", json={"is_admin": True}) as response:
                    return response.status == 200
            except Exception as e:
                logger.error(f"API error setting admin: {e}")
                return False

    async def update_profile(self, telegram_id: int, profile_data: Dict[str, Any]) -> bool:
        async with aiohttp.ClientSession() as session:
            try:
                async with session.put(f"{self.base_url}/users/{telegram_id}/profile", json=profile_data) as response:
                    return response.status == 200
            except Exception as e:
                logger.error(f"API error updating profile: {e}")
                return False

    async def trigger_custom_error(self, room_id: str, error_id: int) -> bool:
        async with aiohttp.ClientSession() as session:
            try:
                async with session.post(f"{self.base_url}/errors/trigger", json={
                    "roomId": room_id,
                    "errorType": "custom",
                    "errorId": error_id
                }) as response:
                    return response.status == 200
            except Exception as e:
                logger.error(f"API error triggering custom error: {e}")
                return False

    async def get_participants(self, room_id: str) -> List[Dict]:
        async with aiohttp.ClientSession() as session:
            try:
                async with session.get(f"{self.base_url}/rooms/{room_id}/participants") as response:
                    if response.status == 200:
                        data = await response.json()
                        return data.get("participants", [])
                    return []
            except Exception as e:
                logger.error(f"API error fetching participants: {e}")
                return []

# Initialize
db = Database(DATABASE_FILE)
api = LivaTalkAPI(LIVATALK_API_URL)

def get_user_email(user_id: int, username: str = None) -> str:
    return f"{username or f'user{user_id}'}@livatalk.org"

def create_main_menu(user_role: str) -> InlineKeyboardMarkup:
    keyboard = [
        [InlineKeyboardButton(text="🏠 Create Room", callback_data="create_room")],
        [InlineKeyboardButton(text="👤 My Profile", callback_data="profile")],
        [InlineKeyboardButton(text="📋 My Rooms", callback_data="my_rooms")],
        [InlineKeyboardButton(text="👥 Room Participants", callback_data="room_participants")],  # New button
        [InlineKeyboardButton(text="📊 Platform Stats", callback_data="platform_stats")],
        [InlineKeyboardButton(text="ℹ️ Help", callback_data="help")]
    ]
    if user_role == 'admin':
        keyboard.insert(1, [InlineKeyboardButton(text="🔑 Generate Code", callback_data="generate_code")])
        keyboard.insert(2, [InlineKeyboardButton(text="👑 Add Admin", callback_data="add_admin")])
        keyboard.insert(3, [InlineKeyboardButton(text="🚨 Ошибка мамонту", callback_data="custom_error")])
    return InlineKeyboardMarkup(inline_keyboard=keyboard)

# Handlers
@router.message(Command("start"))
async def cmd_start(message: Message, state: FSMContext):
    user = message.from_user
    user_id = user.id
    role = db.get_user_role(user_id)
    db.add_user(user_id, user.username, user.first_name, user.last_name)
    if role == 'pending':
        await message.answer(
            "🔐 <b>Access Restricted</b>\n\nEnter access code.",
            parse_mode="HTML",
            reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Help", callback_data="help")]])
        )
        await state.set_state(AccessStates.waiting_for_code)
    else:
        await message.answer(
            "🏠 <b>LivaTalk Main Menu</b>\n\nChoose an action:",
            parse_mode="HTML",
            reply_markup=create_main_menu(role)
        )

@router.message(StateFilter(AccessStates.waiting_for_code))
async def process_access_code(message: Message, state: FSMContext):
    code = message.text.strip()
    user_id = message.from_user.id
    if db.validate_code(code, user_id):
        await message.answer(
            "✅ Access granted! You are now a worker.",
            reply_markup=create_main_menu('worker')
        )
        user = message.from_user
        user_email = get_user_email(user_id, user.username)
        await api.set_admin(user_id, user_email)
    else:
        await message.answer("❌ Invalid or used code. Try again.")
    await state.clear()

@router.message(StateFilter(AccessStates.waiting_for_admin_id))
async def process_admin_id(message: Message, state: FSMContext):
    try:
        new_admin_id = int(message.text.strip())
        user_id = message.from_user.id
        if db.get_user_role(user_id) != 'admin':
            await message.answer("Access Denied: Admins only")
            return
        db.set_user_role(new_admin_id, 'admin')
        await message.answer(f"✅ User {new_admin_id} is now an admin!")
        await state.clear()
        await message.answer(
            "🏠 <b>LivaTalk Main Menu</b>\n\nChoose an action:",
            parse_mode="HTML",
            reply_markup=create_main_menu('admin')
        )
    except ValueError:
        await message.answer("❌ Invalid user ID. Enter a number.")

@router.callback_query(lambda c: c.data == "main_menu")
async def callback_main_menu(callback: CallbackQuery):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    if role == 'pending':
        await callback.message.edit_text(
            "🔐 <b>Access Restricted</b>\n\nEnter access code.",
            reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Help", callback_data="help")]])
        )
    else:
        await callback.message.edit_text(
            "🏠 <b>LivaTalk Main Menu</b>\n\nChoose an action:",
            parse_mode="HTML",
            reply_markup=create_main_menu(role)
        )
    await callback.answer()

@router.callback_query(lambda c: c.data == "generate_code")
async def callback_generate_code(callback: CallbackQuery):
    user_id = callback.from_user.id
    if db.get_user_role(user_id) != 'admin':
        await callback.answer("Access Denied: Admins only", show_alert=True)
        return
    code = db.generate_code(user_id)
    await callback.message.edit_text(
        f"🔑 <b>New Access Code</b>\n\n<code>{code}</code>\n\nShare with users to grant worker access.",
        parse_mode="HTML",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Back", callback_data="main_menu")]])
    )
    await callback.answer()

@router.callback_query(lambda c: c.data == "add_admin")
async def callback_add_admin(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    if db.get_user_role(user_id) != 'admin':
        await callback.answer("Access Denied: Admins only", show_alert=True)
        return
    await callback.message.edit_text(
        "👑 <b>Add Admin</b>\n\nEnter the user_id of the new admin (number):",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Back", callback_data="main_menu")]])
    )
    await state.set_state(AccessStates.waiting_for_admin_id)
    await callback.answer()

@router.callback_query(lambda c: c.data == "profile")
async def callback_profile(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    if role == 'pending':
        await callback.answer("Access Denied: Enter access code", show_alert=True)
        return
    profile = db.get_profile(user_id)
    text = f"👤 <b>Your Profile ({'Admin' if role == 'admin' else 'Worker'})</b>\n\n"
    if profile:
        text += f"🔖 <b>Nickname:</b> {profile['nickname'] or 'Not set'}\n"
        text += f"📝 <b>Bio:</b> {profile['bio'] or 'Not set'}\n"
        text += f"🖼️ <b>Avatar:</b> {profile['avatar_url'] or 'Not set'}\n"
        text += f"🐦 <b>Twitter:</b> {profile['twitter_link'] or 'Not set'}\n"
        text += f"💼 <b>LinkedIn:</b> {profile['linkedin_link'] or 'Not set'}\n"
    else:
        text += "Profile not configured.\n"
    text += "\nSelect what to edit:"
    keyboard = [
        [InlineKeyboardButton(text="📝 Bio", callback_data="edit_bio")],
        [InlineKeyboardButton(text="🖼️ Avatar", callback_data="edit_avatar")],
        [InlineKeyboardButton(text="🔖 Nickname", callback_data="edit_nickname")],
        [InlineKeyboardButton(text="🐦 Twitter", callback_data="edit_twitter")],
        [InlineKeyboardButton(text="💼 LinkedIn", callback_data="edit_linkedin")],
        [InlineKeyboardButton(text="🔙 Back", callback_data="main_menu")]
    ]
    await callback.message.edit_text(text, parse_mode="HTML", reply_markup=InlineKeyboardMarkup(inline_keyboard=keyboard))
    await callback.answer()

@router.callback_query(lambda c: c.data == "edit_bio")
async def edit_bio(callback: CallbackQuery, state: FSMContext):
    await callback.message.edit_text("📝 <b>Edit Bio</b>\n\nEnter new bio (up to 200 characters):")
    await state.set_state(ProfileStates.waiting_bio)
    await callback.answer()

@router.message(StateFilter(ProfileStates.waiting_bio))
async def process_bio(message: Message, state: FSMContext):
    bio = message.text.strip()[:200]
    user_id = message.from_user.id
    db.update_profile(user_id, {"bio": bio})
    success = await api.update_profile(user_id, {"bio": bio})
    status = "✅" if success else "⚠️ (saved locally)"
    await message.answer(f"{status} Bio updated!")
    await state.clear()
    await callback_profile(CallbackQuery(id=0, from_user=message.from_user, message=message, data="profile"), state)

@router.callback_query(lambda c: c.data == "edit_nickname")
async def edit_nickname(callback: CallbackQuery, state: FSMContext):
    await callback.message.edit_text("🔖 <b>Edit Nickname</b>\n\nEnter new nickname:")
    await state.set_state(ProfileStates.waiting_nickname)
    await callback.answer()

@router.message(StateFilter(ProfileStates.waiting_nickname))
async def process_nickname(message: Message, state: FSMContext):
    nickname = message.text.strip()[:50]
    user_id = message.from_user.id
    db.update_profile(user_id, {"nickname": nickname})
    await api.update_profile(user_id, {"nickname": nickname})
    await message.answer("✅ Nickname updated!")
    await state.clear()
    await callback_profile(CallbackQuery(id=0, from_user=message.from_user, message=message, data="profile"), state)

@router.callback_query(lambda c: c.data == "edit_twitter")
async def edit_twitter(callback: CallbackQuery, state: FSMContext):
    await callback.message.edit_text("🐦 <b>Edit Twitter</b>\n\nEnter Twitter link (https://twitter.com/...):")
    await state.set_state(ProfileStates.waiting_twitter)
    await callback.answer()

@router.message(StateFilter(ProfileStates.waiting_twitter))
async def process_twitter(message: Message, state: FSMContext):
    twitter = message.text.strip()
    if not re.match(r'^https?://(www\.)?twitter\.com/', twitter):
        await message.answer("❌ Invalid Twitter link!")
        await state.clear()
        return
    user_id = message.from_user.id
    db.update_profile(user_id, {"twitter_link": twitter})
    await api.update_profile(user_id, {"twitter_link": twitter})
    await message.answer("✅ Twitter updated!")
    await state.clear()
    await callback_profile(CallbackQuery(id=0, from_user=message.from_user, message=message, data="profile"), state)

@router.callback_query(lambda c: c.data == "edit_linkedin")
async def edit_linkedin(callback: CallbackQuery, state: FSMContext):
    await callback.message.edit_text("💼 <b>Edit LinkedIn</b>\n\nEnter LinkedIn link (https://linkedin.com/...):")
    await state.set_state(ProfileStates.waiting_linkedin)
    await callback.answer()

@router.message(StateFilter(ProfileStates.waiting_linkedin))
async def process_linkedin(message: Message, state: FSMContext):
    linkedin = message.text.strip()
    if not re.match(r'^https?://(www\.)?linkedin\.com/', linkedin):
        await message.answer("❌ Invalid LinkedIn link!")
        await state.clear()
        return
    user_id = message.from_user.id
    db.update_profile(user_id, {"linkedin_link": linkedin})
    await api.update_profile(user_id, {"linkedin_link": linkedin})
    await message.answer("✅ LinkedIn updated!")
    await state.clear()
    await callback_profile(CallbackQuery(id=0, from_user=message.from_user, message=message, data="profile"), state)

@router.callback_query(lambda c: c.data == "edit_avatar")
async def edit_avatar(callback: CallbackQuery, state: FSMContext):
    await callback.message.edit_text("🖼️ <b>Edit Avatar</b>\n\nSend a photo for the avatar:")
    await state.set_state(ProfileStates.waiting_avatar)
    await callback.answer()

@router.message(lambda m: m.photo, StateFilter(ProfileStates.waiting_avatar))
async def process_avatar(message: Message, state: FSMContext):
    photo = message.photo[-1]
    user_id = message.from_user.id
    avatar_url = f"https://livatalk.org/avatar/{user_id}_{photo.file_id}.jpg"
    db.update_profile(user_id, {"avatar_url": avatar_url})
    await api.update_profile(user_id, {"avatar_url": avatar_url})
    await message.answer(f"✅ Avatar updated! URL: {avatar_url}")
    await state.clear()
    await callback_profile(CallbackQuery(id=0, from_user=message.from_user, message=message, data="profile"), state)

@router.callback_query(lambda c: c.data == "create_room")
async def callback_create_room(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    if db.get_user_role(user_id) not in ['worker', 'admin']:
        await callback.answer("Access Denied: Enter access code", show_alert=True)
        return
    await callback.message.edit_text(
        "🏠 <b>Create New Room</b>\n\nEnter a name for your room:\n<i>E.g., Morning Standup, Team Meeting, Project Presentation</i>",
        parse_mode="HTML"
    )
    await state.set_state(CreateRoomStates.waiting_for_room_name)
    await callback.answer()

@router.message(StateFilter(CreateRoomStates.waiting_for_room_name))
async def process_room_name(message: Message, state: FSMContext):
    room_name = message.text.strip()
    if len(room_name) < 3 or len(room_name) > 50:
        await message.answer(
            "❌ Room name must be 3-50 characters.",
            reply_markup=create_main_menu(db.get_user_role(message.from_user.id))
        )
        await state.clear()
        return
    room_id = str(uuid.uuid4())[:8]
    user = message.from_user
    user_email = get_user_email(user.id, user.username)
    await message.answer("⏳ Creating room...")
    result = await api.create_room(room_id, user_email, user.first_name or user.username, user.id)
    if result:
        db.add_user_room(user.id, room_id, room_name)
        await api.set_admin(user.id, user_email)
        room_url = f"http://localhost:3000/room/{room_id}"
        success_text = f"""
✅ <b>Room Created! (You are Admin)</b>
🏠 <b>Name:</b> {room_name}
🆔 <b>Room ID:</b> <code>{room_id}</code>
🔗 <b>Link:</b> <code>{room_url}</code>
<b>How to use:</b>
1. Share the link or Room ID with participants
2. They can join at localhost:3000 with the ID
<i>💡 Replace localhost with your IP for external access</i>
<i>Room is active! Configure your profile in the menu.</i>
        """
        keyboard = [
            [InlineKeyboardButton(text="👤 My Profile", callback_data="profile")],
            [InlineKeyboardButton(text="📋 My Rooms", callback_data="my_rooms")],
            [InlineKeyboardButton(text="🏠 Create Another", callback_data="create_room")],
            [InlineKeyboardButton(text="🔙 Main Menu", callback_data="main_menu")]
        ]
        await message.answer(success_text, parse_mode="HTML", reply_markup=InlineKeyboardMarkup(inline_keyboard=keyboard))
    else:
        await message.answer(
            "❌ Failed to create room. Try again later.",
            reply_markup=create_main_menu(db.get_user_role(message.from_user.id))
        )
    await state.clear()

@router.callback_query(lambda c: c.data == "my_rooms")
async def callback_my_rooms(callback: CallbackQuery):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    if role == 'pending':
        await callback.answer("Access Denied: Enter access code", show_alert=True)
        return
    rooms = db.get_user_rooms(user_id)
    if not rooms:
        await callback.message.edit_text(
            "📋 <b>Your Rooms</b>\n\nYou have no active rooms.",
            parse_mode="HTML",
            reply_markup=create_main_menu(role)
        )
        return
    text = "📋 <b>Your Rooms</b>\n\n"
    keyboard = []
    for room_id, room_name, created_at in rooms:
        text += f"🏠 {room_name} (<code>{room_id}</code>)\nCreated: {created_at}\n\n"
        keyboard.append([InlineKeyboardButton(text=f"👥 {room_name}", callback_data=f"participants_{room_id}")])
    keyboard.append([InlineKeyboardButton(text="🔙 Back", callback_data="main_menu")])
    await callback.message.edit_text(
        text,
        parse_mode="HTML",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=keyboard)
    )
    await callback.answer()

@router.callback_query(lambda c: c.data.startswith("participants_"))
async def callback_room_participants(callback: CallbackQuery):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    if role not in ['worker', 'admin']:
        await callback.answer("Access Denied: Only workers or admins", show_alert=True)
        return
    room_id = callback.data.split("_")[1]
    participants = await api.get_participants(room_id)
    if not participants:
        await callback.message.edit_text(
            f"👥 <b>Participants in Room {room_id}</b>\n\nNo participants found.",
            parse_mode="HTML",
            reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Back", callback_data="my_rooms")]])
        )
        return
    text = f"👥 <b>Participants in Room {room_id}</b>\n\n"
    for p in participants:
        text += (
            f"👤 <b>{p.get('nickname') or p.get('name', 'Unknown')}</b>\n"
            f"📧 Email: {p.get('email', 'Unknown')}\n"
            f"🌐 IP: {p.get('ip_address', 'Unknown')}\n"
            f"💻 OS: {p.get('os', 'Unknown')}\n"
            f"🌐 Browser: {p.get('browser', 'Unknown')}\n\n"
        )
    await callback.message.edit_text(
        text,
        parse_mode="HTML",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Back", callback_data="my_rooms")]])
    )
    await callback.answer()

@router.callback_query(lambda c: c.data == "platform_stats")
async def callback_platform_stats(callback: CallbackQuery):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    if role == 'pending':
        await callback.answer("Access Denied: Enter access code", show_alert=True)
        return
    stats_text = """
📊 <b>Platform Stats</b>
🔢 Active Rooms: 42
👥 Participants: 128
🕒 Avg Session Time: 45 minutes
<i>Data updates hourly</i>
    """
    await callback.message.edit_text(
        stats_text,
        parse_mode="HTML",
        reply_markup=create_main_menu(role)
    )
    await callback.answer()

@router.callback_query(lambda c: c.data == "help")
async def callback_help(callback: CallbackQuery):
    user_id = callback.from_user.id
    role = db.get_user_role(user_id)
    help_text = """
🆘 <b>LivaTalk Bot Help</b>
<b>Commands:</b>
/start - Main menu
/help - This help
<b>For Workers & Admins:</b>
1️⃣ Create Room: Start new meetings
2️⃣ Profile: Set bio, avatar, links
3️⃣ My Rooms: View active rooms
4️⃣ Room Participants: View participant details
<b>For Admins:</b>
🔑 Generate access codes
👑 Add admins
🚨 Trigger custom errors
<b>Support:</b>
📧 support@livatalk.org
<i>LivaTalk - Next-gen video platform</i>
    """
    if role == 'pending':
        help_text = "🔐 Access restricted. Enter an access code to unlock features."
    await callback.message.edit_text(
        help_text,
        parse_mode="HTML",
        reply_markup=create_main_menu(role)
    )
    await callback.answer()

# Bot setup
async def set_bot_commands():
    commands = [
        BotCommand(command="start", description="🏠 Main Menu"),
        BotCommand(command="help", description="🆘 Help")
    ]
    await bot.set_my_commands(commands)

async def main():
    logger.info("🤖 Starting LivaTalk Telegram Bot...")
    await set_bot_commands()
    dp.include_router(router)
    await dp.start_polling(bot)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("👋 LivaTalk Bot stopped")
    except Exception as e:
        logger.error(f"❌ Bot startup error: {e}")