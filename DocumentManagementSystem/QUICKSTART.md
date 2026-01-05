# Quick Start Guide

## 5-Minute Setup

### Prerequisites
- Node.js 18+ installed
- PostgreSQL running locally

### Quick Steps

#### 1. Copy environment file
```bash
cp .env.example .env
```

#### 2. Edit .env with your database credentials
```bash
# Linux/Mac
nano .env

# Windows
notepad .env
```

Change these lines:
```
DATABASE_USER=docuser
DATABASE_PASSWORD=your_password_here
```

#### 3. Create PostgreSQL database
```bash
createdb docmgmt
createuser docuser -P
# Enter password when prompted
```

#### 4. Install and build
```bash
npm install
npm run build
```

#### 5. Initialize database
```bash
npm run migrate
```

#### 6. Start the server
```bash
npm run dev
```

You should see:
```
✓ Server listening on port 3000
✨ System ready for requests!
```

---

## First API Test

### Register a user
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@example.com",
    "password": "DemoPass123",
    "fullName": "Demo User"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@example.com",
    "password": "DemoPass123"
  }'
```

Copy the `token` from the response.

### Create a document
```bash
TOKEN="your_token_here"

curl -X POST http://localhost:3000/api/documents \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Document",
    "content": "This is my first document!",
    "description": "Testing the system",
    "accessLevel": "private"
  }'
```

### Search
```bash
curl "http://localhost:3000/api/search?q=document" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Using Postman

1. Download [Postman](https://www.postman.com/downloads/)
2. Import collection from examples below
3. Set variable `{{base_url}}` to `http://localhost:3000/api`
4. Set variable `{{token}}` after login
5. Run requests

---

## JavaScript Example

```javascript
const API = 'http://localhost:3000/api';

// Register
async function register(email, password, fullName) {
  const res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, fullName })
  });
  return res.json();
}

// Login
async function login(email, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  return data.token;
}

// Create document
async function createDoc(token, title, content) {
  const res = await fetch(`${API}/documents`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ title, content, accessLevel: 'private' })
  });
  return res.json();
}

// Usage
(async () => {
  await register('user@example.com', 'SecurePass123', 'John Doe');
  const token = await login('user@example.com', 'SecurePass123');
  const doc = await createDoc(token, 'My Doc', 'Content here');
  console.log('Document created:', doc);
})();
```

---

## Common Issues

### "Cannot find module 'pg'"
```bash
# Re-install dependencies
rm -rf node_modules
npm install
```

### "Database connection refused"
```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT 1"

# If not running:
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql
# Windows: Start PostgreSQL from Services
```

### "Port 3000 already in use"
```bash
# Change port in .env
PORT=3001

# Or kill existing process (macOS/Linux)
lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9
```

### "JWT token invalid"
- Ensure you're using token from login response
- Check Authorization header format: `Bearer TOKEN`
- Token expires after 7 days, login again

---

## Next Steps

1. **Read the documentation:**
   - [API.md](API.md) - Full API reference
   - [ARCHITECTURE.md](ARCHITECTURE.md) - System design
   - [DEPLOYMENT.md](DEPLOYMENT.md) - Production setup

2. **Explore the code:**
   - [src/services/](src/services/) - Business logic
   - [src/routes/](src/routes/) - API endpoints
   - [src/db/](src/db/) - Database layer

3. **Run tests:**
   ```bash
   npm test
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

---

## Getting Help

- Check [API.md](API.md) for endpoint details
- See [DEPLOYMENT.md](DEPLOYMENT.md) for troubleshooting
- Review [ARCHITECTURE.md](ARCHITECTURE.md) for design patterns
- Check server logs: `tail -f logs/app.log`

Happy coding! 🚀
