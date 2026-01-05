#!/bin/bash

# Setup and Installation Script for Document Management System
# This script automates the complete setup process

set -e

echo "=========================================="
echo "Document Management System Setup"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo "${YELLOW}Checking prerequisites...${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "${RED}✗ Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
else
    NODE_VERSION=$(node -v)
    echo "${GREEN}✓ Node.js ${NODE_VERSION} found${NC}"
fi

# Check npm
if ! command -v npm &> /dev/null; then
    echo "${RED}✗ npm is not installed${NC}"
    exit 1
else
    NPM_VERSION=$(npm -v)
    echo "${GREEN}✓ npm ${NPM_VERSION} found${NC}"
fi

# Check Docker (optional)
if command -v docker &> /dev/null; then
    echo "${GREEN}✓ Docker found$(NC)"
    DOCKER_AVAILABLE=true
else
    echo "${YELLOW}⚠ Docker not found (optional, for containerized setup)${NC}"
    DOCKER_AVAILABLE=false
fi

echo ""
echo "${YELLOW}Installing dependencies...${NC}"

# Install backend dependencies
echo "Installing backend dependencies..."
npm install
echo "${GREEN}✓ Backend dependencies installed${NC}"

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..
echo "${GREEN}✓ Frontend dependencies installed${NC}"

echo ""
echo "${YELLOW}Setting up environment...${NC}"

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    cp .env.example .env
    echo "${GREEN}✓ Created .env file${NC}"
else
    echo "${YELLOW}⚠ .env already exists (skipping)${NC}"
fi

# Create frontend .env if it doesn't exist
if [ ! -f frontend/.env ]; then
    cp frontend/.env.example frontend/.env
    echo "${GREEN}✓ Created frontend/.env file${NC}"
else
    echo "${YELLOW}⚠ frontend/.env already exists (skipping)${NC}"
fi

echo ""
echo "${GREEN}=========================================="
echo "Setup Complete!"
echo "==========================================${NC}"
echo ""
echo "Next steps:"
echo ""
echo "Option 1: Run with Docker Compose (Recommended)"
echo "  ${YELLOW}docker-compose up${NC}"
echo ""
echo "Option 2: Run locally with Node.js"
echo "  Terminal 1: ${YELLOW}npm run dev:backend${NC}"
echo "  Terminal 2: ${YELLOW}npm run dev:frontend${NC}"
echo ""
echo "Option 3: Run full stack"
echo "  ${YELLOW}npm run dev:all${NC}"
echo ""
echo "Run tests:"
echo "  ${YELLOW}npm test${NC}"
echo ""
echo "For more information, see QUICKSTART.md or DEVELOPMENT.md"
echo ""
