# Development Guide

## Overview
This document provides setup and development instructions for the Intelligent Document Management System.

## Prerequisites

### Required Software
- **Node.js 18+** (LTS recommended)
- **PostgreSQL 12+** 
- **Docker & Docker Compose** (optional, for containerized setup)
- **Git**
- **npm 9+** or **yarn**

### System Requirements
- **RAM**: Minimum 4GB (8GB recommended)
- **Disk**: Minimum 2GB free space
- **OS**: Windows, macOS, or Linux

## Local Development Setup

### 1. Clone and Install Dependencies

```bash
# Navigate to project directory
cd DocumentManagementSystem

# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Configure Environment Variables

```bash
# Copy the example .env file
cp .env.example .env

# Edit .env with your settings
# Minimum changes needed:
# - DB_PASSWORD: Set a secure password
# - JWT_SECRET: Set a secure random string
```

### 3. Set Up PostgreSQL Database

**Option A: Using Docker Compose (Recommended)**

```bash
# Start PostgreSQL container only
docker-compose up -d postgres

# Wait for postgres to be healthy (check logs)
docker-compose logs postgres
```

**Option B: Local PostgreSQL Installation**

```bash
# Windows (via PostgreSQL installer or Chocolatey)
choco install postgresql

# macOS (via Homebrew)
brew install postgresql@15

# Linux (Ubuntu/Debian)
sudo apt-get install postgresql postgresql-contrib
```

After installation:
```bash
# Create database and user
createdb docmgmt
createuser docmgmt_user
psql -d docmgmt -c "ALTER USER docmgmt_user WITH PASSWORD 'secure_password_123';"
```

### 4. Run Database Schema

```bash
# Build TypeScript
npm run build

# Start backend in development mode (will auto-initialize schema)
npm run dev

# In another terminal, verify connection
npm test
```

## Running the Application

### Development Mode (Backend Only)

```bash
# Terminal 1: Start backend server
npm run dev:backend

# Backend runs on http://localhost:3000
# API Documentation: http://localhost:3000/api-docs
```

### Development Mode (Frontend Only)

```bash
# Terminal 1: Start backend
npm run dev:backend

# Terminal 2: Start frontend dev server
npm run dev:frontend

# Frontend runs on http://localhost:3001
# Accessible at http://localhost:3001
```

### Development Mode (Full Stack)

```bash
# Start both backend and frontend concurrently
npm run dev:all

# Backend: http://localhost:3000
# Frontend: http://localhost:3001
```

### Docker Compose (Containerized Stack)

```bash
# Start all services (PostgreSQL, Backend, Frontend)
npm run docker:up

# View logs
npm run docker:logs

# Stop all services
npm run docker:down
```

**Environment overrides for Docker:**
```bash
# .env file for Docker
DB_USER=docmgmt_user
DB_PASSWORD=secure_password_123
DB_NAME=docmgmt
JWT_SECRET=your-secret-key-change-in-production
```

## Testing

### Run All Tests

```bash
# Run backend tests once
npm test

# Run backend tests in watch mode
npm test:watch

# Run with UI dashboard
npm test:ui
```

### Test Coverage

```bash
# View coverage report
npm test -- --coverage
```

### Frontend Tests

```bash
cd frontend

# Run frontend tests
npm test

# Watch mode
npm test:watch
```

## Project Structure

```
DocumentManagementSystem/
├── src/
│   ├── server.ts              # Express server setup
│   ├── db/
│   │   ├── connection.ts      # PostgreSQL connection pool
│   │   └── schema.ts          # Database schema initialization
│   ├── middleware/
│   │   └── authMiddleware.ts  # JWT & error handling
│   ├── routes/
│   │   ├── authRoutes.ts      # Auth endpoints
│   │   ├── documentRoutes.ts  # Document CRUD
│   │   └── searchRoutes.ts    # Search endpoints
│   ├── services/
│   │   ├── authService.ts     # Auth logic
│   │   ├── documentService.ts # Document logic
│   │   ├── searchService.ts   # Search engine
│   │   └── collaborationEngine.ts # WebSocket sync
│   └── tests/
│       ├── authService.test.ts
│       ├── documentService.test.ts
│       └── searchService.test.ts
├── frontend/
│   ├── src/
│   │   ├── pages/             # Page components
│   │   ├── context/           # React context (auth)
│   │   ├── services/          # API client
│   │   ├── App.tsx            # Main app component
│   │   └── main.tsx           # React entry point
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml         # Container orchestration
├── .env.example              # Environment template
└── package.json              # Backend dependencies
```

## API Endpoints

### Authentication
```
POST   /api/auth/register       - Register new user
POST   /api/auth/login          - Login user
GET    /api/auth/profile        - Get user profile
PUT    /api/auth/profile        - Update profile
```

### Documents
```
POST   /api/documents           - Create document
GET    /api/documents           - List user's documents
GET    /api/documents/:id       - Get document
PUT    /api/documents/:id       - Update document
DELETE /api/documents/:id       - Delete document
GET    /api/documents/:id/versions - Get version history
```

### Search
```
GET    /api/search?q=...        - Basic search
POST   /api/search/advanced     - Advanced search
GET    /api/search/trending     - Trending documents
GET    /api/search/within/:id   - Search within document
```

### WebSocket
```
WS     ws://localhost:3000      - Real-time collaboration
```

## Debugging

### Backend Debugging

```bash
# Run with verbose logging
DEBUG=* npm run dev:backend

# VS Code debug configuration in .vscode/launch.json:
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Backend",
      "program": "${workspaceFolder}/node_modules/.bin/tsx",
      "args": ["watch", "src/server.ts"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### Frontend Debugging

```bash
# Use React Developer Tools browser extension
# Built-in browser DevTools (F12)
# VS Code debug configuration in .vscode/launch.json:
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "chrome",
      "request": "launch",
      "name": "Launch Chrome",
      "url": "http://localhost:3001",
      "webRoot": "${workspaceFolder}/frontend/src"
    }
  ]
}
```

### Database Debugging

```bash
# Connect to PostgreSQL directly
psql -U docmgmt_user -d docmgmt

# Useful queries:
\dt                           # List tables
\d tablename                  # Describe table
SELECT version();             # Show PostgreSQL version
```

## Troubleshooting

### Port Already in Use

```bash
# Find process using port 3000 (backend)
lsof -i :3000
# Kill the process
kill -9 <PID>

# For port 3001 (frontend)
lsof -i :3001
kill -9 <PID>

# Or use different ports in .env:
PORT=3002
# And update frontend proxy in vite.config.ts
```

### Database Connection Failed

```bash
# Check PostgreSQL is running
psql -U docmgmt_user -d docmgmt -c "SELECT 1"

# Verify .env settings match database config
cat .env | grep DB_

# Reset database
dropdb docmgmt
createdb docmgmt
# Then restart backend to reinitialize schema
```

### Docker Issues

```bash
# Clear all containers and volumes
docker-compose down -v

# Rebuild images
docker-compose build --no-cache

# Start fresh
docker-compose up
```

### WebSocket Connection Failed

```bash
# Ensure backend is running on correct port
curl http://localhost:3000/health

# Check .env REACT_APP_WS_URL points to correct server
cat .env | grep WS_URL

# Verify WebSocket server is initialized in server.ts
# Check browser console for detailed errors
```

### Tests Failing

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Run specific test file
npm test -- authService.test.ts

# Run with verbose output
npm test -- --reporter=verbose
```

## Performance Optimization

### Database
- Indexes are created on all frequently queried columns
- Connection pooling is enabled (pool size: 20)
- Slow query logging for queries > 1000ms

### Frontend
- Components lazy-loaded with React.lazy()
- Vite handles code splitting automatically
- Consider enabling service workers for offline support

### Caching
- Frontend API calls can be cached with SWR or React Query
- Database query results cached in memory (optional implementation)

## Security Checklist

### Before Production
- [ ] Change JWT_SECRET to a random 32+ character string
- [ ] Change DB_PASSWORD to a strong password
- [ ] Enable HTTPS/SSL certificates
- [ ] Set NODE_ENV=production
- [ ] Review CORS settings in server.ts
- [ ] Enable rate limiting (already configured at 100 req/min)
- [ ] Set secure cookie flags for authentication
- [ ] Regular security audits: `npm audit`

### Dependencies
```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix
```

## Deployment

### Environment Variables for Production
```env
NODE_ENV=production
DB_HOST=your-prod-db-host
DB_PORT=5432
DB_USER=prod_user
DB_PASSWORD=<strong-password>
DB_NAME=docmgmt_prod
JWT_SECRET=<random-32-char-string>
PORT=3000
```

### Docker Deployment

```bash
# Build production images
docker-compose -f docker-compose.yml build

# Push to Docker Hub or registry
docker tag docmgmt-backend your-registry/docmgmt-backend:1.0.0
docker push your-registry/docmgmt-backend:1.0.0

# Deploy with docker-compose
docker-compose up -d
```

## Useful Commands Reference

```bash
# Development
npm run dev              # Backend only
npm run dev:all         # Full stack
npm run dev:frontend    # Frontend only

# Testing
npm test                # Run all tests
npm test:watch         # Watch mode
npm test:ui            # UI dashboard

# Building
npm run build           # Compile TypeScript
npm run build:frontend  # Build frontend bundle

# Docker
docker-compose up      # Start all services
docker-compose down    # Stop all services
docker-compose logs    # View logs

# Database
npm run migrate         # Run migrations (if configured)

# Code Quality
npm run lint           # Run ESLint
npm run format         # Format with Prettier
```

## Additional Resources

- **Express.js**: https://expressjs.com/
- **PostgreSQL**: https://www.postgresql.org/
- **React**: https://react.dev/
- **TypeScript**: https://www.typescriptlang.org/
- **Vitest**: https://vitest.dev/
- **Docker**: https://www.docker.com/
- **WebSocket**: https://developer.mozilla.org/en-US/docs/Web/API/WebSocket

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review error logs in console output
3. Check backend health: `curl http://localhost:3000/health`
4. Review API documentation: `http://localhost:3000/api-docs`
5. Open an issue with:
   - Description of problem
   - Steps to reproduce
   - Error logs/screenshots
   - System info (OS, Node version, etc.)

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run tests: `npm test`
4. Commit: `git commit -am 'Add feature'`
5. Push: `git push origin feature/your-feature`
6. Create Pull Request

---

**Last Updated**: 2024
**Maintained By**: CS Student
**License**: MIT
