# SkyEcosystem API Contracts

## Overview
This document defines the API contracts for the SkyEcosystem video conferencing platform backend integration.

## Database Models

### Room
```json
{
  "_id": "ObjectId",
  "roomId": "string (unique)",
  "name": "string",
  "createdBy": "string (email)",
  "participants": [
    {
      "email": "string",
      "name": "string", 
      "joinedAt": "Date",
      "isVideoOn": "boolean",
      "isAudioOn": "boolean"
    }
  ],
  "settings": {
    "maxParticipants": "number",
    "isRecording": "boolean",
    "aiTranslationEnabled": "boolean"
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Message
```json
{
  "_id": "ObjectId",
  "roomId": "string",
  "userEmail": "string",
  "userName": "string",
  "message": "string",
  "messageType": "text|system|file",
  "files": [
    {
      "fileName": "string",
      "fileSize": "number",
      "fileType": "string",
      "filePath": "string"
    }
  ],
  "timestamp": "Date"
}
```

### User
```json
{
  "_id": "ObjectId", 
  "email": "string (unique)",
  "name": "string",
  "preferences": {
    "theme": "light|dark",
    "defaultMicDevice": "string",
    "notifications": "boolean"
  },
  "lastActive": "Date",
  "createdAt": "Date"
}
```

### File
```json
{
  "_id": "ObjectId",
  "fileName": "string",
  "originalName": "string", 
  "fileSize": "number",
  "fileType": "string",
  "filePath": "string",
  "uploadedBy": "string (email)",
  "roomId": "string",
  "uploadedAt": "Date"
}
```

## API Endpoints

### Room Management

#### POST /api/rooms/create
Create a new room
```json
// Request
{
  "roomId": "string",
  "userEmail": "string",
  "userName": "string"
}

// Response
{
  "success": true,
  "room": {
    "roomId": "string",
    "participants": [],
    "settings": {}
  }
}
```

#### POST /api/rooms/join
Join an existing room
```json
// Request  
{
  "roomId": "string",
  "userEmail": "string", 
  "userName": "string"
}

// Response
{
  "success": true,
  "room": {
    "roomId": "string",
    "participants": [],
    "messages": []
  }
}
```

#### GET /api/rooms/:roomId/participants
Get room participants
```json
// Response
{
  "success": true,
  "participants": [
    {
      "email": "string",
      "name": "string",
      "isVideoOn": "boolean", 
      "isAudioOn": "boolean",
      "joinedAt": "Date"
    }
  ]
}
```

#### POST /api/rooms/:roomId/leave
Leave a room
```json
// Request
{
  "userEmail": "string"
}

// Response  
{
  "success": true,
  "message": "Left room successfully"
}
```

### Chat System

#### GET /api/messages/:roomId
Get chat messages for a room
```json
// Response
{
  "success": true,
  "messages": [
    {
      "_id": "string",
      "userEmail": "string", 
      "userName": "string",
      "message": "string",
      "files": [],
      "timestamp": "Date",
      "messageType": "text|system|file"
    }
  ]
}
```

#### POST /api/messages/send
Send a message
```json
// Request
{
  "roomId": "string",
  "userEmail": "string",
  "userName": "string", 
  "message": "string",
  "messageType": "text|system"
}

// Response
{
  "success": true,
  "message": {
    "_id": "string",
    "userEmail": "string",
    "userName": "string", 
    "message": "string",
    "timestamp": "Date"
  }
}
```

### File Management

#### POST /api/files/upload
Upload a file
```json
// Request (multipart/form-data)
{
  "file": "File",
  "roomId": "string", 
  "userEmail": "string"
}

// Response
{
  "success": true,
  "file": {
    "_id": "string",
    "fileName": "string",
    "fileSize": "number",
    "fileType": "string",
    "uploadedAt": "Date"
  }
}
```

#### GET /api/files/download/:fileId
Download a file
- Returns file stream

### User Management

#### POST /api/users/preferences
Update user preferences
```json
// Request
{
  "email": "string",
  "preferences": {
    "theme": "light|dark",
    "defaultMicDevice": "string", 
    "notifications": "boolean"
  }
}

// Response
{
  "success": true,
  "user": {
    "email": "string",
    "preferences": {}
  }
}
```

#### GET /api/users/preferences/:email
Get user preferences
```json
// Response
{
  "success": true,
  "preferences": {
    "theme": "light|dark",
    "defaultMicDevice": "string",
    "notifications": "boolean"
  }
}
```

## Frontend Integration Points

### Mock Data Replacement
The following mock data in `mock.js` will be replaced with API calls:

1. **mockData.currentUser** → API call to get/create user
2. **mockData.participants** → `/api/rooms/:roomId/participants`
3. **mockData.chatMessages** → `/api/messages/:roomId`
4. **Room joining logic** → `/api/rooms/join`
5. **Message sending** → `/api/messages/send`
6. **File uploads** → `/api/files/upload`
7. **Theme preferences** → `/api/users/preferences`

### WebSocket Integration (Future Enhancement)
For real-time features:
- Real-time participant updates
- Live chat messages
- File upload notifications
- AI translation status updates

## Error Handling

### Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": "Additional error details"
  }
}
```

### Common Error Codes
- `ROOM_NOT_FOUND` - Room does not exist
- `ROOM_FULL` - Room has reached maximum participants
- `INVALID_EMAIL` - Email format is invalid
- `FILE_TOO_LARGE` - Uploaded file exceeds size limit
- `UNSUPPORTED_FILE_TYPE` - File type not supported
- `UNAUTHORIZED` - User not authorized for action

## Implementation Notes

1. **File Storage**: Files will be stored in `/app/uploads/` directory
2. **File Size Limit**: Maximum 10MB per file
3. **Supported File Types**: All types allowed (as per requirements)
4. **Database**: MongoDB with Mongoose ODM
5. **Authentication**: Simple email-based identification (no complex auth for MVP)
6. **Real-time Updates**: WebSocket integration for live features (future)

## Testing Requirements

1. Room creation and joining flow
2. Message sending and retrieval
3. File upload and download
4. Participant management
5. User preferences persistence
6. Error handling for all endpoints

This contract ensures seamless integration between frontend mock data and real backend APIs while maintaining all existing functionality.