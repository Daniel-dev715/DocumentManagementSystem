# API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Authentication API

### Register User
```
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "fullName": "John Doe"
}

Response (201):
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe"
  }
}
```

### Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123"
}

Response (200):
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "user"
  }
}
```

### Get Profile
```
GET /auth/profile
Authorization: Bearer <TOKEN>

Response (200):
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "user",
    "isActive": true,
    "createdAt": "2025-01-03T12:00:00Z"
  }
}
```

### Update Profile
```
PUT /auth/profile
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "fullName": "Jane Doe",
  "avatarUrl": "https://example.com/avatar.jpg"
}

Response (200):
{
  "message": "Profile updated successfully",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "Jane Doe"
  }
}
```

---

## Documents API

### Create Document
```
POST /documents
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "title": "Project Proposal",
  "content": "Full document content here...",
  "description": "Q1 project proposal",
  "accessLevel": "private"
}

Response (201):
{
  "message": "Document created successfully",
  "document": {
    "id": "uuid",
    "title": "Project Proposal",
    "createdAt": "2025-01-03T12:00:00Z"
  }
}
```

### List Documents
```
GET /documents?limit=20&offset=0
Authorization: Bearer <TOKEN>

Response (200):
{
  "documents": [
    {
      "id": "uuid",
      "title": "Project Proposal",
      "description": "Q1 project proposal",
      "accessLevel": "private",
      "createdAt": "2025-01-03T12:00:00Z",
      "updatedAt": "2025-01-03T12:00:00Z"
    }
  ],
  "pagination": {
    "total": 50,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### Get Document
```
GET /documents/:documentId
Authorization: Bearer <TOKEN>

Response (200):
{
  "document": {
    "id": "uuid",
    "title": "Project Proposal",
    "description": "Q1 project proposal",
    "accessLevel": "private",
    "currentVersion": 5,
    "createdAt": "2025-01-03T12:00:00Z",
    "updatedAt": "2025-01-03T15:30:00Z"
  },
  "content": "Full document content here..."
}
```

### Update Document
```
PUT /documents/:documentId
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "content": "Updated document content...",
  "changeSummary": "Fixed typos and updated section 3"
}

Response (200):
{
  "message": "Document updated successfully",
  "version": {
    "number": 6,
    "contentHash": "abc123...",
    "createdAt": "2025-01-03T16:00:00Z"
  }
}
```

### Delete Document
```
DELETE /documents/:documentId
Authorization: Bearer <TOKEN>

Response (200):
{
  "message": "Document deleted successfully"
}
```

### Get Document History
```
GET /documents/:documentId/versions?limit=50&offset=0
Authorization: Bearer <TOKEN>

Response (200):
{
  "versions": [
    {
      "number": 5,
      "contentHash": "abc123...",
      "summary": "Fixed typos",
      "authorId": "uuid",
      "createdAt": "2025-01-03T15:30:00Z"
    },
    {
      "number": 4,
      "contentHash": "def456...",
      "summary": "Initial version",
      "authorId": "uuid",
      "createdAt": "2025-01-03T12:00:00Z"
    }
  ],
  "pagination": {
    "limit": 50,
    "offset": 0
  }
}
```

### Get Specific Version
```
GET /documents/:documentId/versions/:versionNumber
Authorization: Bearer <TOKEN>

Response (200):
{
  "version": {
    "number": 4,
    "content": "Document content for this version...",
    "contentHash": "def456...",
    "summary": "Initial version",
    "createdAt": "2025-01-03T12:00:00Z"
  }
}
```

### Share Document
```
POST /documents/:documentId/share
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "userId": "target-user-uuid",
  "permission": "edit"
}

Response (200):
{
  "message": "Document shared successfully"
}

Permissions:
- "view" - Read-only access
- "edit" - Can modify content
- "manage" - Can share with others and manage access
```

---

## Search API

### Basic Search
```
GET /search?q=python+algorithms&limit=20&offset=0
Authorization: Bearer <TOKEN>

Response (200):
{
  "query": "python algorithms",
  "results": [
    {
      "id": "uuid",
      "title": "Python Algorithm Guide",
      "description": "Comprehensive guide to algorithms",
      "relevanceScore": 0.85,
      "matchedFields": ["title", "content"],
      "createdAt": "2025-01-03T12:00:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### Advanced Search
```
POST /search/advanced
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "keywords": "database design",
  "owner": "optional-user-uuid",
  "accessLevel": "public",
  "createdAfter": "2025-01-01T00:00:00Z",
  "createdBefore": "2025-01-31T23:59:59Z",
  "limit": 20,
  "offset": 0
}

Response (200):
{
  "results": [
    {
      "id": "uuid",
      "title": "Database Design Patterns",
      "description": "Advanced patterns",
      "accessLevel": "public",
      "createdAt": "2025-01-15T12:00:00Z"
    }
  ],
  "pagination": {
    "total": 45,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### Trending Documents
```
GET /search/trending?days=7&limit=10
Authorization: Bearer <TOKEN>

Response (200):
{
  "period": "7 days",
  "results": [
    {
      "id": "uuid",
      "title": "Popular Document",
      "description": "Recently accessed",
      "score": 45.2,
      "createdAt": "2025-01-01T12:00:00Z"
    }
  ]
}
```

### Search Within Document
```
GET /search/within/:documentId?keyword=important&version=5
Authorization: Bearer <TOKEN>

Response (200):
{
  "documentId": "uuid",
  "keyword": "important",
  "matches": [
    {
      "line": 15,
      "content": "This is an important finding in the research...",
      "preview": "This is an important finding..."
    },
    {
      "line": 42,
      "content": "The most important aspect is...",
      "preview": "The most important aspect..."
    }
  ],
  "totalMatches": 7
}
```

---

## WebSocket API

### Connection
```
ws://localhost:3000?token=JWT_TOKEN
```

### Events Sent by Client

#### Join Document
```json
{
  "type": "join",
  "documentId": "uuid"
}
```

#### Edit Document
```json
{
  "type": "edit",
  "documentId": "uuid",
  "operation": "insert",
  "index": 42,
  "content": "inserted text",
  "operationId": "op-uuid"
}
```

#### Update Cursor Position
```json
{
  "type": "cursor",
  "documentId": "uuid",
  "position": 150
}
```

#### Update Presence
```json
{
  "type": "presence",
  "documentId": "uuid",
  "selection": {
    "start": 100,
    "end": 200
  }
}
```

#### Acknowledge Operation
```json
{
  "type": "acknowledge",
  "documentId": "uuid",
  "operationId": "op-uuid"
}
```

### Events Received from Server

#### User Joined
```json
{
  "type": "user-joined",
  "userId": "uuid",
  "timestamp": "2025-01-03T12:00:00Z"
}
```

#### Remote Edit
```json
{
  "type": "remote-edit",
  "userId": "uuid",
  "operation": {
    "type": "insert",
    "index": 42,
    "content": "text"
  },
  "operationId": "op-uuid"
}
```

#### Cursor Position
```json
{
  "type": "cursor-position",
  "userId": "uuid",
  "position": 150
}
```

#### Presence Update
```json
{
  "type": "presence-update",
  "userId": "uuid",
  "presence": [
    {
      "userId": "uuid",
      "cursorPosition": 150,
      "selection": {
        "start": 100,
        "end": 200
      },
      "timestamp": "2025-01-03T12:00:00Z"
    }
  ]
}
```

#### Error
```json
{
  "type": "error",
  "message": "Invalid message format"
}
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid token |
| 403 | Forbidden - Access denied |
| 404 | Not Found - Resource not found |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Server Error - Internal error |

---

## Error Response Format

```json
{
  "error": "Error message describing what went wrong",
  "timestamp": "2025-01-03T12:00:00Z",
  "path": "/api/documents/invalid-id"
}
```

---

## Rate Limiting

- Limit: 100 requests per minute per IP
- Headers included in response:
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Requests remaining
  - `X-RateLimit-Reset`: Unix timestamp when limit resets

---

## Examples Using cURL

### Register and Login
```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123",
    "fullName": "John Doe"
  }'

# Login and save token
TOKEN=$(curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }' | jq -r '.token')

echo "Token: $TOKEN"
```

### Create and Search
```bash
# Create document
curl -X POST http://localhost:3000/api/documents \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Document",
    "content": "This is important content",
    "accessLevel": "private"
  }'

# Search
curl "http://localhost:3000/api/search?q=important" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Examples Using JavaScript

### Register and Create Document
```javascript
const API_URL = 'http://localhost:3000/api';

// Register
const registerRes = await fetch(`${API_URL}/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'SecurePass123',
    fullName: 'John Doe'
  })
});

// Login
const loginRes = await fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'SecurePass123'
  })
});

const { token } = await loginRes.json();

// Create document
const createRes = await fetch(`${API_URL}/documents`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'My Document',
    content: 'Document content here',
    accessLevel: 'private'
  })
});

const { document } = await createRes.json();
console.log('Document created:', document);
```

### Real-time Collaboration
```javascript
const token = 'your-jwt-token';
const ws = new WebSocket(`ws://localhost:3000?token=${token}`);

ws.onopen = () => {
  // Join document
  ws.send(JSON.stringify({
    type: 'join',
    documentId: 'doc-uuid'
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  if (message.type === 'remote-edit') {
    console.log('User made edit:', message);
    // Apply edit to local content
  } else if (message.type === 'cursor-position') {
    console.log('User cursor at:', message.position);
    // Update cursor display
  } else if (message.type === 'user-joined') {
    console.log('User joined:', message.userId);
  }
};

// Send an edit
ws.send(JSON.stringify({
  type: 'edit',
  documentId: 'doc-uuid',
  operation: 'insert',
  index: 0,
  content: 'Hello world',
  operationId: 'op-unique-id'
}));
```

---

## Testing Checklist

- [ ] User can register with valid credentials
- [ ] User cannot register with duplicate email
- [ ] User can login with correct password
- [ ] User cannot login with wrong password
- [ ] User can create, read, update, delete documents
- [ ] User cannot access others' private documents
- [ ] User can share documents with others
- [ ] Search returns relevant results
- [ ] Document versions are properly recorded
- [ ] Real-time edits sync across clients
- [ ] Cursor positions update in real-time
- [ ] Rate limiting works correctly
