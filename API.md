# Bizcord API Specification

Welcome to the **Bizcord Setup Challenge**. Your goal is to build a backend that satisfies the following REST and WebSocket specifications. All API requests should accept and return JSON.

## CORE REST FEATURES

### 1. Connection Health Check
Used by the frontend to verify the server is a valid Bizcord backend.
- **Endpoint**: `GET /api/health`
- **CORS requirements**: Must allow origins `*` (or the specific frontend URL) and allow `GET`, `POST`, `DELETE`, `OPTIONS` methods.
- **Response Schema** (200 OK):
  ```json
  {
    "type": "object",
    "properties": {
      "status": { "type": "string", "enum": ["ok"] },
      "version": { "type": "string" }
    },
    "required": ["status", "version"]
  }
  ```
- **Example Response**:
  ```json
  {
    "status": "ok",
    "version": "1.0.0"
  }
  ```

### 2. Authentication
Simple authentication without email verification. Usernames must be unique. All subsequent authenticated endpoints require an `Authorization` header with the JWT:
`Authorization: Bearer <your_jwt_token>`

#### Register
- **Endpoint**: `POST /api/auth/register`
- **Request Body Schema**:
  ```json
  {
    "type": "object",
    "properties": {
      "username": { "type": "string", "minLength": 1 },
      "password": { "type": "string", "minLength": 1 }
    },
    "required": ["username", "password"]
  }
  ```
- **Example Request**:
  ```json
  {
    "username": "alice123",
    "password": "supersecurepassword"
  }
  ```
- **Response Schema** (201 Created or 200 OK):
  ```json
  {
    "type": "object",
    "properties": {
      "token": { "type": "string" },
      "user": {
        "type": "object",
        "properties": {
          "id": { "type": "string" },
          "username": { "type": "string" }
        },
        "required": ["id", "username"]
      }
    },
    "required": ["token", "user"]
  }
  ```
- **Example Response**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "usr_94812",
      "username": "alice123"
    }
  }
  ```

#### Login
- **Endpoint**: `POST /api/auth/login`
- **Request Body Schema**: Identical to Register
- **Response Schema**: Identical to Register

### 3. Channels
Multiple channels per server. Any authenticated user can create or delete channels.

#### List Channels
- **Endpoint**: `GET /api/channels`
- **Headers**: `Authorization: Bearer <token>`
- **Response Schema** (200 OK):
  ```json
  {
    "type": "array",
    "items": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" }
      },
      "required": ["id", "name"]
    }
  }
  ```
- **Example Response**:
  ```json
  [
    {
      "id": "c1",
      "name": "general"
    },
    {
      "id": "c2",
      "name": "engineering"
    }
  ]
  ```

#### Create Channel
- **Endpoint**: `POST /api/channels`
- **Headers**: `Authorization: Bearer <token>`
- **Request Body Schema**:
  ```json
  {
    "type": "object",
    "properties": {
      "name": { "type": "string", "minLength": 1 }
    },
    "required": ["name"]
  }
  ```
- **Example Request**:
  ```json
  {
    "name": "marketing"
  }
  ```
- **Response Schema** (201 Created or 200 OK):
  ```json
  {
    "type": "object",
    "properties": {
      "id": { "type": "string" },
      "name": { "type": "string" }
    },
    "required": ["id", "name"]
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "c3",
    "name": "marketing"
  }
  ```

#### Delete Channel
- **Endpoint**: `DELETE /api/channels/:id`
- **Headers**: `Authorization: Bearer <token>`
- **Response Schema** (200 OK):
  ```json
  {
    "type": "object",
    "properties": {
      "success": { "type": "boolean" }
    },
    "required": ["success"]
  }
  ```
- **Example Response**:
  ```json
  {
    "success": true
  }
  ```

---

## REAL-TIME COMMUNICATION (WebSocket)

The frontend connects via a plain WebSocket to `ws://<server_url>/ws`.
All messages exchanged are JSON strings containing a `type` property.

### Connection & Authentication

Immediately after connecting, the client authenticates:

**Client -> Server (Auth Schema):**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["auth"] },
    "token": { "type": "string" }
  },
  "required": ["type", "token"]
}
```
**Example Payload**:
```json
{
  "type": "auth",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Server -> Client (Auth Success Schema):**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["auth_success"] },
    "user": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "username": { "type": "string" }
      },
      "required": ["id", "username"]
    }
  },
  "required": ["type", "user"]
}
```
**Example Payload**:
```json
{
  "type": "auth_success",
  "user": {
    "id": "usr_94812",
    "username": "alice123"
  }
}
```

### Initial Data Load (Message History)

Immediately upon successfully authenticating, the server must supply the connected client with all saved message history to display.

**Server -> Client (History Schema):**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["message_history"] },
    "messages": {
      "type": "array",
      "items": { "description": "Message objects matching the channel_message schema below." }
    }
  },
  "required": ["type", "messages"]
}
```
**Example Payload**:
```json
{
  "type": "message_history",
  "messages": [
    {
      "type": "channel_message",
      "id": "m1",
      "channelId": "c1",
      "userId": "usr_111",
      "username": "bobTheBuilder",
      "content": "Hello everyone!",
      "timestamp": "2026-03-17T12:00:00Z"
    }
  ]
}
```

### Online Users (Presence)
Triggered when a user connects/disconnects, or periodically broadcasted.

**Server -> Client Schema:**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["presence"] },
    "users": {
        "type": "array",
        "items": {
            "type": "object",
            "properties": {
                "id": { "type": "string" },
                "username": { "type": "string" },
                "status": { "type": "string", "enum": ["online", "offline"] }
            },
            "required": ["id", "username", "status"]
        }
    }
  },
  "required": ["type", "users"]
}
```
**Example Payload**:
```json
{
  "type": "presence",
  "users": [
    {
      "id": "usr_94812",
      "username": "alice123",
      "status": "online"
    },
    {
      "id": "usr_111",
      "username": "bobTheBuilder",
      "status": "online"
    }
  ]
}
```

### Sending & Receiving Messages

**Client -> Server (Send Message Schema):**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["message"] },
    "channelId": { "type": "string" },
    "content": { "type": "string", "minLength": 1 }
  },
  "required": ["type", "channelId", "content"]
}
```
**Example Payload**:
```json
{
  "type": "message",
  "channelId": "c1",
  "content": "Did anyone see the new deployment?"
}
```

**Server -> Broadcast (Channel Message Schema):**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["channel_message"] },
    "id": { "type": "string" },
    "channelId": { "type": "string" },
    "userId": { "type": "string" },
    "username": { "type": "string" },
    "content": { "type": "string" },
    "timestamp": { "type": "string", "format": "date-time" },
    "reactions": { "type": "object", "additionalProperties": { "type": "array", "items": { "type": "string" } } }
  },
  "required": ["type", "id", "channelId", "userId", "username", "content", "timestamp"]
}
```
**Example Payload**:
```json
{
  "type": "channel_message",
  "id": "m2",
  "channelId": "c1",
  "userId": "usr_94812",
  "username": "alice123",
  "content": "Did anyone see the new deployment?",
  "timestamp": "2026-03-17T12:05:30Z",
  "reactions": {
    "👍": ["usr_111"]
  }
}
```

---

## ADVANCED FEATURES

### Replying to Messages (Enriched)

When a client replies to a message, the server must fetch the referenced message and append a `replyToMessage` object containing a "blurb" of the original content.

**Client -> Server Schema:**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["reply"] },
    "channelId": { "type": "string" },
    "messageId": { "type": "string" },
    "content": { "type": "string" }
  },
  "required": ["type", "channelId", "messageId", "content"]
}
```
**Example Payload**:
```json
{
  "type": "reply",
  "channelId": "c1",
  "messageId": "m2",
  "content": "Yes, it looks great!"
}
```

**Server -> Broadcast (Enriched Reply Message Schema):**
_Notice this implies appending to the standard `channel_message` schema._
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["channel_message"] },
    "replyTo": { "type": "string", "description": "The ID of the message being replied to" },
    "replyToMessage": {
      "type": "object",
      "properties": {
        "contentBlurb": { "type": "string", "description": "Snippet of original content" },
        "authorUsername": { "type": "string", "description": "Original author username" }
      },
      "required": ["contentBlurb", "authorUsername"]
    }
  },
  "required": ["type", "replyTo", "replyToMessage"]
}
```
**Example Payload**:
```json
{
  "type": "channel_message",
  "id": "m3",
  "channelId": "c1",
  "userId": "usr_111",
  "username": "bobTheBuilder",
  "content": "Yes, it looks great!",
  "timestamp": "2026-03-17T12:06:15Z",
  "replyTo": "m2",
  "replyToMessage": {
    "contentBlurb": "Did anyone see the new...",
    "authorUsername": "alice123"
  }
}
```

### Reactions
The frontend tracks arrays of user IDs for each emoji. The backend should append the ID or pass it through.

**Client -> Server Schema:**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["react"] },
    "channelId": { "type": "string" },
    "messageId": { "type": "string" },
    "emoji": { "type": "string" }
  },
  "required": ["type", "channelId", "messageId", "emoji"]
}
```
**Example Payload**:
```json
{
  "type": "react",
  "channelId": "c1",
  "messageId": "m3",
  "emoji": "🎉"
}
```

**Server -> Broadcast Schema:**
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["message_reaction"] },
    "channelId": { "type": "string" },
    "messageId": { "type": "string" },
    "userId": { "type": "string" },
    "emoji": { "type": "string" }
  },
  "required": ["type", "channelId", "messageId", "userId", "emoji"]
}
```
**Example Payload**:
```json
{
  "type": "message_reaction",
  "channelId": "c1",
  "messageId": "m3",
  "userId": "usr_94812",
  "emoji": "🎉"
}
```

---

## Error Handling
If a client does something invalid over the REST API, return a 4xx level status code with a JSON body containing a `message` property.

If over WebSocket, send an error payload:
```json
{
  "type": "object",
  "properties": {
    "type": { "type": "string", "enum": ["error"] },
    "message": { "type": "string" }
  },
  "required": ["type", "message"]
}
```
**Example Payload**:
```json
{
  "type": "error",
  "message": "Invalid token provided during authentication"
}
```
