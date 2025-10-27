#!/bin/bash

# 123Peace Alumni Management System - Installation Script
# This script will set up everything you need to run the application

set -e

echo "================================"
echo "123Peace Installation Script"
echo "================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js v18 or higher.${NC}"
    echo "Download from: https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}✓ Node.js found:${NC} $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm found:${NC} $(npm --version)"

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}⚠ PostgreSQL is not installed or not in PATH.${NC}"
    echo "Please install PostgreSQL 14+ and create a database named 'peace123'"
    echo "macOS: brew install postgresql@14"
    echo "Then run: createdb peace123"
    echo ""
    read -p "Have you installed PostgreSQL and created the database? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo -e "${GREEN}✓ PostgreSQL found:${NC} $(psql --version)"
fi

# Install backend dependencies
echo ""
echo "📦 Installing backend dependencies..."
npm install

# Install frontend dependencies
echo ""
echo "📦 Installing frontend dependencies..."
cd client
npm install
cd ..

echo -e "${GREEN}✓ Dependencies installed${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo ""
    echo -e "${YELLOW}⚠ .env file not found. Creating from .env.example...${NC}"
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}✓ .env file created${NC}"
        echo -e "${YELLOW}⚠ Please edit .env file and update:${NC}"
        echo "   - DATABASE_URL (your PostgreSQL connection string)"
        echo "   - JWT_SECRET (change to a secure random string)"
        echo "   - SMTP credentials (for email notifications)"
        echo ""
        read -p "Press enter after you've updated the .env file..."
    else
        echo -e "${RED}❌ .env.example not found. Please create .env manually.${NC}"
        exit 1
    fi
fi

# Generate Prisma Client
echo ""
echo "🔧 Generating Prisma Client..."
npx prisma generate

echo -e "${GREEN}✓ Prisma Client generated${NC}"

# Run database migrations
echo ""
echo "🗄️  Running database migrations..."
echo -e "${YELLOW}This will create all the database tables.${NC}"

if npx prisma migrate dev --name init; then
    echo -e "${GREEN}✓ Database migrations completed${NC}"
else
    echo -e "${YELLOW}⚠ Migrations may have already been run or there was an error.${NC}"
    echo "You can try: npx prisma migrate reset (WARNING: This will delete all data)"
fi

# Create uploads directory
echo ""
echo "📁 Creating uploads directory..."
mkdir -p uploads/temp
echo -e "${GREEN}✓ Uploads directory created${NC}"

# Print success message
echo ""
echo "================================"
echo -e "${GREEN}✅ Installation Complete!${NC}"
echo "================================"
echo ""
echo "🚀 To start the application:"
echo ""
echo "   npm run dev"
echo ""
echo "   This will start both backend (port 5000) and frontend (port 3000)"
echo ""
echo "📝 Or run separately:"
echo "   Terminal 1: npm run server"
echo "   Terminal 2: cd client && npm start"
echo ""
echo "🌐 Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:5000/api"
echo "   Prisma Studio: npx prisma studio"
echo ""
echo "👤 First Steps:"
echo "   1. Go to http://localhost:3000/register"
echo "   2. Create an admin account"
echo "   3. Login and start using the system"
echo ""
echo "📚 Documentation:"
echo "   - README.md - Full documentation"
echo "   - SETUP.md - Detailed setup guide"
echo "   - FINAL_PROJECT_STATUS.md - Project status and next steps"
echo "   - COMPLETE_FRONTEND_PAGES.md - Frontend implementation guide"
echo ""
echo -e "${GREEN}Happy coding! 🎉${NC}"
echo ""
