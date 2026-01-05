# Installation & Deployment Guide

## System Requirements

### Development Environment
- **Node.js:** 18.0.0 or higher
- **npm:** 9.0.0 or higher
- **PostgreSQL:** 12.0 or higher
- **RAM:** 2 GB minimum
- **Disk Space:** 5 GB minimum

### Production Environment
- **Node.js:** 18 LTS
- **PostgreSQL:** 14+ with replication setup
- **RAM:** 8 GB minimum
- **CPU:** 4+ cores
- **Disk Space:** 100 GB+ (configurable)

---

## Local Development Setup

### Step 1: Clone Repository
```bash
cd ~/projects
git clone <repository-url>
cd DocumentManagementSystem
```

### Step 2: Install Dependencies
```bash
npm install
```

This installs:
- Express (web framework)
- PostgreSQL driver
- JWT authentication
- bcrypt (password hashing)
- WebSocket support
- TypeScript support

### Step 3: Setup PostgreSQL

#### On Windows (using PostgreSQL installer)
```bash
# Create database
psql -U postgres -c "CREATE DATABASE docmgmt;"

# Create user with password
psql -U postgres -c "CREATE USER docuser WITH PASSWORD 'securepassword';"

# Grant privileges
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE docmgmt TO docuser;"
```

#### On macOS (using Homebrew)
```bash
brew install postgresql
brew services start postgresql

# Create database and user
createdb docmgmt
createuser docuser -P  # Set password when prompted
psql docmgmt -c "GRANT ALL PRIVILEGES ON DATABASE docmgmt TO docuser;"
```

#### On Linux (Ubuntu/Debian)
```bash
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql

# Create database and user
sudo -u postgres createdb docmgmt
sudo -u postgres createuser docuser -P
sudo -u postgres psql -c "ALTER ROLE docuser WITH PASSWORD 'securepassword';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE docmgmt TO docuser;"
```

### Step 4: Configure Environment Variables
```bash
cp .env.example .env
```

Edit `.env` with your settings:
```
DATABASE_URL=postgresql://docuser:securepassword@localhost:5432/docmgmt
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=docuser
DATABASE_PASSWORD=securepassword
DATABASE_NAME=docmgmt

PORT=3000
NODE_ENV=development

JWT_SECRET=your-random-secret-key-change-this
JWT_EXPIRY=7d

MAX_FILE_SIZE=52428800
UPLOAD_DIR=./uploads
CHUNK_SIZE=1048576

SEARCH_INDEX_PATH=./search_index
BATCH_INDEX_SIZE=100

LOG_LEVEL=info
```

### Step 5: Initialize Database Schema
```bash
npm run migrate
```

Output should show:
```
✓ Database schema initialized successfully
```

### Step 6: Start Development Server
```bash
npm run dev
```

You should see:
```
🚀 Initializing Intelligent Document Management System...

📦 Setting up database schema...
✓ Database connected and ready

✓ Server listening on port 3000
✓ WebSocket server ready at ws://localhost:3000
✓ API documentation at http://localhost:3000/api/docs

✨ System ready for requests!
```

### Step 7: Test the Installation
```bash
# Health check
curl http://localhost:3000/health

# API documentation
curl http://localhost:3000/api/docs

# Register a test user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123",
    "fullName": "Test User"
  }'
```

---

## Build for Production

### Step 1: Build TypeScript
```bash
npm run build
```

Creates `/dist` directory with compiled JavaScript.

### Step 2: Verify Build
```bash
ls -la dist/
# Should show all .js files corresponding to .ts files
```

### Step 3: Start Production Server
```bash
npm start
```

Or use a process manager:

#### Using PM2
```bash
# Install PM2 globally
npm install -g pm2

# Start with PM2
pm2 start dist/server.js --name "docmgmt"

# View logs
pm2 logs docmgmt

# Restart on file changes (development)
pm2 start dist/server.js --watch

# Save configuration
pm2 save
pm2 startup
```

#### Using systemd (Linux)
Create `/etc/systemd/system/docmgmt.service`:
```ini
[Unit]
Description=Document Management System
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/docmgmt
ExecStart=/usr/bin/node /var/www/docmgmt/dist/server.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Then:
```bash
sudo systemctl daemon-reload
sudo systemctl start docmgmt
sudo systemctl enable docmgmt
sudo systemctl status docmgmt
```

---

## Docker Deployment

### Create Dockerfile
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY dist ./dist

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["node", "dist/server.js"]
```

### Build Docker Image
```bash
docker build -t docmgmt:latest .
```

### Run with Docker Compose
Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: docmgmt
      POSTGRES_USER: docuser
      POSTGRES_PASSWORD: securepassword
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  app:
    build: .
    environment:
      DATABASE_URL: postgresql://docuser:securepassword@postgres:5432/docmgmt
      PORT: 3000
      JWT_SECRET: ${JWT_SECRET:-change-me-in-production}
    ports:
      - "3000:3000"
    depends_on:
      - postgres
    restart: unless-stopped

volumes:
  postgres_data:
```

Run:
```bash
docker-compose up -d
```

---

## Performance Tuning

### PostgreSQL Configuration

Edit `/etc/postgresql/14/main/postgresql.conf`:

```ini
# Connection pool
max_connections = 200
shared_buffers = 256MB        # 25% of RAM for 1GB
effective_cache_size = 1GB    # 50-75% of RAM

# Performance
work_mem = 4MB
maintenance_work_mem = 64MB

# Query planning
random_page_cost = 1.1        # For SSD drives

# Checkpoints
checkpoint_completion_target = 0.9
wal_buffers = 16MB

# Logging slow queries
log_min_duration_statement = 1000  # 1 second
```

Restart PostgreSQL:
```bash
sudo systemctl restart postgresql
```

### Node.js Configuration
```bash
# Increase file descriptors
ulimit -n 65536

# Enable clustering (multi-core)
export UV_THREADPOOL_SIZE=128
```

### Nginx Reverse Proxy
```nginx
upstream app {
  server localhost:3000;
  server localhost:3001;
  server localhost:3002;
  keepalive 64;
}

server {
  listen 80;
  server_name api.example.com;

  # Redirect to HTTPS
  return 301 https://$server_name$request_uri;
}

server {
  listen 443 ssl http2;
  server_name api.example.com;

  ssl_certificate /etc/letsencrypt/live/api.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

  # Security headers
  add_header Strict-Transport-Security "max-age=31536000" always;
  add_header X-Frame-Options "SAMEORIGIN" always;
  add_header X-Content-Type-Options "nosniff" always;

  location / {
    proxy_pass http://app;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  # WebSocket upgrade
  location /ws {
    proxy_pass http://app;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 86400;
  }
}
```

---

## Monitoring & Maintenance

### Health Checks
```bash
# API health
curl http://localhost:3000/health

# Database connection test
psql docmgmt -U docuser -c "SELECT NOW();"

# Log monitoring
tail -f logs/app.log | grep ERROR
```

### Database Maintenance
```bash
# Backup database
pg_dump docmgmt > docmgmt_backup.sql

# Restore database
psql docmgmt < docmgmt_backup.sql

# Analyze query performance
psql docmgmt -c "ANALYZE;"

# Vacuum (cleanup)
psql docmgmt -c "VACUUM ANALYZE;"

# Check indexes
psql docmgmt -c "SELECT * FROM pg_stat_user_indexes;"
```

### Log Rotation
Create `/etc/logrotate.d/docmgmt`:
```
/var/log/docmgmt/*.log {
  daily
  rotate 14
  compress
  delaycompress
  notifempty
  create 0640 www-data www-data
  sharedscripts
  postrotate
    systemctl reload docmgmt > /dev/null 2>&1 || true
  endscript
}
```

---

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Database Connection Error
```bash
# Test PostgreSQL connection
psql -h localhost -U docuser -d docmgmt -c "SELECT 1"

# Check PostgreSQL status
sudo systemctl status postgresql
```

### WebSocket Connection Failed
```bash
# Check if server is running
curl http://localhost:3000/health

# Check for proxy issues
# (WebSocket requires HTTP/1.1 upgrade, not HTTP/2)
```

### High Memory Usage
```bash
# Check node memory
ps aux | grep node

# Monitor over time
watch -n 1 'ps aux | grep node'

# Profile heap dump
node --inspect dist/server.js
# Then use Chrome DevTools
```

---

## Security Checklist

- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET (32+ characters)
- [ ] Enable HTTPS with valid certificates
- [ ] Configure CORS properly (not *)
- [ ] Setup rate limiting
- [ ] Enable database backups
- [ ] Configure firewall rules
- [ ] Use environment variables for secrets
- [ ] Enable audit logging
- [ ] Setup monitoring and alerts
- [ ] Regular security updates
- [ ] Review access control policies

---

## Scaling for Production

### Single Server (up to 1000 users)
```
Load: HTTP/HTTPS → Node.js → PostgreSQL
```

### Multiple Servers (up to 10,000 users)
```
Load Balancer (Nginx) → [Server 1, 2, 3] → PostgreSQL Primary
                                        → PostgreSQL Replica
```

### Enterprise Scale (100,000+ users)
```
CDN → Load Balancer → Microservices
                   ├→ Auth Service
                   ├→ Document Service
                   ├→ Search Service
                   └→ Notification Service
                   
Cache Layer: Redis
Search Engine: Elasticsearch
Message Queue: RabbitMQ
Database: PostgreSQL Cluster
```

---

For more information, see [ARCHITECTURE.md](ARCHITECTURE.md) and [README.md](README.md).
