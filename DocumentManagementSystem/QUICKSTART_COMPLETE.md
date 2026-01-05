# 🚀 Quick Start Guide

## 60-Second Setup

### Option 1: Docker Compose (Recommended - Fastest)

```bash
# 1. Clone and navigate to project
cd DocumentManagementSystem

# 2. Copy environment file
cp .env .env.local

# 3. Start everything with one command
docker-compose up

# 4. Open in browser
# Frontend: http://localhost:3001
# Backend: http://localhost:3000
# API Docs: http://localhost:3000/api-docs
```

**That's it!** Everything will be running in ~1 minute.

---

### Option 2: Local Node.js Setup

#### Prerequisites
- Node.js 18+ installed
- PostgreSQL 12+ running on localhost:5432
- Default credentials: user=`docmgmt_user`, password=`secure_password_123`

#### Steps

```bash
# 1. Install dependencies
npm install
cd frontend && npm install && cd ..

# 2. Start backend (Terminal 1)
npm run dev:backend
# Backend will auto-initialize database schema

# 3. Start frontend (Terminal 2)
npm run dev:frontend

# 4. Open browser
# Frontend: http://localhost:3001
# Backend: http://localhost:3000
```

---

## 🔐 First Time Login

### Create Test Account

1. Click "Register" on login page
2. Enter test credentials:
   - **Email**: `test@example.com`
   - **Password**: `TestPassword123!` (min 8 chars)
   - **Full Name**: `Test User`
3. Click "Register"

### Auto-Login
You'll be automatically redirected to Documents page

---

## 📝 Try These Features

### 1. Create Your First Document
```
1. Click "+ New Document"
2. Enter title: "My First Document"
3. Click "Save"
4. Start typing in the editor
```

### 2. Real-Time Collaboration
```
1. Open document in two browser tabs
2. Type in one tab - changes appear instantly in other
3. See cursor position of other user
4. Try simultaneous editing
```

### 3. Search Documents
```
1. Go to Search page
2. Try searching for keywords like "test" or "document"
3. Results ranked by relevance (TF-IDF algorithm)
4. Click to open matching document
```

### 4. Document Versioning
```
1. Open a document
2. Make some changes and save
3. Click "Version History"
4. See all previous versions with timestamps
5. Click to view or restore older versions
```

### 5. Share Documents
```
1. Open document
2. Click "Share"
3. Enter another user's email
4. Choose permission: View, Edit, or Manage
5. Click "Grant Access"
```

---

## 📊 View API Documentation

Visit: **http://localhost:3000/api-docs**

This shows all 20+ endpoints with:
- Request/response examples
- Parameter descriptions
- Authentication requirements
- Error responses

---

## 🧪 Run Tests

```bash
# All backend tests
npm test

# Watch mode (re-run on file change)
npm test:watch

# UI dashboard
npm test:ui

# Frontend tests
cd frontend && npm test
```

**Test Coverage:**
- ✅ Authentication (registration, login, permissions)
- ✅ Document operations (CRUD, versioning, history)
- ✅ Search algorithm (TF-IDF, advanced filtering)
- ✅ Real-time collaboration (WebSocket sync)
- ✅ Access control (permission checking)

---

## 🐳 Docker Commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v

# Rebuild images
docker-compose build --no-cache
```

---

## 🛠️ Development Commands

### Backend Only
```bash
npm run dev          # Start server with hot reload
npm run build        # Compile TypeScript
npm start            # Run compiled code
npm test             # Run tests
```

### Frontend Only
```bash
cd frontend
npm run dev          # Start dev server (hot reload)
npm run build        # Build for production
npm test             # Run tests
```

### Full Stack
```bash
npm run dev:all      # Start backend + frontend in parallel
```

---

## 📁 Project Structure

```
DocumentManagementSystem/
├── src/                          # Backend code
│   ├── server.ts                # Express app
│   ├── db/
│   │   ├── connection.ts        # Database connection
│   │   └── schema.ts            # Table definitions
│   ├── services/                # Business logic
│   │   ├── authService.ts
│   │   ├── documentService.ts
│   │   ├── searchService.ts
│   │   └── collaborationEngine.ts
│   ├── routes/                  # API endpoints
│   ├── middleware/              # Auth & error handling
│   └── tests/                   # Unit tests
│
├── frontend/                     # React app
│   ├── src/
│   │   ├── pages/              # Page components
│   │   ├── context/            # Auth state
│   │   ├── services/           # API client
│   │   ├── App.tsx             # Main component
│   │   └── App.css             # Styles
│   ├── package.json
│   └── vite.config.ts
│
├── docker-compose.yml           # Container setup
├── package.json                 # Backend config
├── tsconfig.json               # TypeScript config
├── .env                        # Environment variables
└── README.md                   # This file
```

---

## 🔍 Key Features Explained

### 1. TF-IDF Search Algorithm
**What it does:** Ranks documents by relevance  
**How it works:**
- Calculates term frequency (how often keyword appears)
- Calculates inverse document frequency (how unique the keyword is)
- Multiplies them together for relevance score
```
TF = 1 + log(frequency)
IDF = log(total_docs / docs_with_term)
Relevance = TF × IDF
```

### 2. Operational Transformation
**What it does:** Merges simultaneous edits without conflicts  
**How it works:**
1. When two users type at same time, operations are buffered
2. Each operation is transformed to account for other user's changes
3. Both users end up with same final document content

### 3. Bcrypt Password Hashing
**What it does:** Securely stores passwords  
**How it works:**
- Generates random salt for each password
- Applies hash function 2^12 times (cost=12)
- Takes ~100ms per login (prevents brute force)
- Impossible to reverse-engineer original password

### 4. JWT Tokens
**What it does:** Stateless authentication  
**How it works:**
1. User logs in → Server creates signed token
2. Token includes user ID and expiration (7 days)
3. Client sends token with each request
4. Server verifies signature without database lookup
5. Token expires automatically

---

## ⚠️ Troubleshooting

### "Cannot connect to PostgreSQL"
```bash
# Check if PostgreSQL is running
psql -U docmgmt_user -d docmgmt -c "SELECT 1"

# If not, start PostgreSQL
# Windows: services.msc → PostgreSQL → Start
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql
```

### "Port 3000 already in use"
```bash
# Find process using port
lsof -i :3000

# Kill it
kill -9 <PID>

# Or change port in .env
PORT=3002
```

### "WebSocket connection failed"
```bash
# Ensure backend is running
curl http://localhost:3000/health

# Check frontend .env
cat frontend/.env | grep WS_URL
```

### "Tests failing"
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install

# Run specific test
npm test -- authService.test.ts
```

---

## 📚 Learn More

- **API Docs**: http://localhost:3000/api-docs
- **Architecture**: See [ARCHITECTURE.md](ARCHITECTURE.md)
- **Full Dev Guide**: See [DEVELOPMENT.md](DEVELOPMENT.md)
- **API Details**: See [API.md](API.md)
- **Deployment**: See [DEPLOYMENT.md](DEPLOYMENT.md)

---

## ✅ Checklist for First Time

- [ ] Started backend and frontend
- [ ] Opened http://localhost:3001 in browser
- [ ] Created test account
- [ ] Created a document
- [ ] Tested real-time collaboration (2 tabs)
- [ ] Searched for documents
- [ ] Viewed document version history
- [ ] Ran tests: `npm test`
- [ ] Viewed API docs: http://localhost:3000/api-docs

---

## 🎓 What This Project Demonstrates

✅ **Software Engineering**
- Layered architecture
- Design patterns (MVC, Repository)
- Error handling
- Code documentation
- Testing practices

✅ **Database Design**
- Normalized schema
- Strategic indexing
- ACID transactions
- Query optimization

✅ **Algorithms**
- TF-IDF ranking algorithm
- Operational Transformation
- Bcrypt hashing
- UUID generation

✅ **Security**
- Password hashing
- JWT authentication
- Role-based access control
- SQL injection prevention

✅ **APIs**
- RESTful design
- WebSocket real-time
- Request validation
- Error responses

✅ **Frontend**
- React with TypeScript
- State management (Context API)
- API integration
- Real-time WebSocket sync

---

**Ready to go? Start with Option 1 (Docker) above!** 🚀

For detailed information, see [DEVELOPMENT.md](DEVELOPMENT.md)
