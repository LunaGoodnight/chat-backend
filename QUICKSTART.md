# Quick Start Guide

## 🚀 Get Started with Docker (Easiest!)

### 1. Start Everything with One Command

```bash
cd chat-backend
docker-compose up -d
```

This starts:
- ✅ Backend server on port 3001
- ✅ PostgreSQL database
- ✅ Automatic database initialization

### 2. Verify It's Running

```bash
# Check containers
docker-compose ps

# View logs
docker-compose logs -f

# Test API
curl http://localhost:3001/health
curl http://localhost:3001/api/rooms
```

## 💻 Local Development (Without Docker)

### Prerequisites
You need PostgreSQL installed locally.

### 1. Install Dependencies

```bash
cd chat-backend
npm install
```

### 2. Setup Database

```bash
# Create database and user (PostgreSQL must be running)
psql -U postgres
CREATE DATABASE chatdb;
CREATE USER chatuser WITH PASSWORD 'chatpassword';
GRANT ALL PRIVILEGES ON DATABASE chatdb TO chatuser;
\q

# Run initialization script
psql -U chatuser -d chatdb -f init.sql
```

### 3. Start Development Server

```bash
npm run dev
```

Server will run on `http://localhost:3001`

## 🧪 Test the API

```bash
# Health check
curl http://localhost:3001/health

# Get all rooms (should show 3 default rooms)
curl http://localhost:3001/api/rooms

# Get room details
curl http://localhost:3001/api/rooms/1

# Get messages (empty at first)
curl http://localhost:3001/api/rooms/1/messages
```

## 📝 Update Frontend

Edit your frontend `.env.local` file:

```env
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

Or for VPS deployment:

```env
NEXT_PUBLIC_SOCKET_URL=http://YOUR_VPS_IP:3001
NEXT_PUBLIC_API_URL=http://YOUR_VPS_IP:3001/api
```

## 🔧 Common Commands

```bash
# Development
npm run dev          # Start dev server with hot reload

# Production
npm run build        # Build TypeScript
npm start            # Start production server

# Docker
docker-compose up -d                 # Start
docker-compose logs -f               # View logs
docker-compose restart               # Restart
docker-compose down                  # Stop
docker-compose up -d --build         # Rebuild and restart
```

## 📚 Next Steps

- Read [README.md](./README.md) for complete API documentation
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for VPS deployment guide
- Configure CORS in `.env` for production
- Implement authentication for production use

## 🧪 Testing Socket.IO

Open browser console and test:

```javascript
// Connect to server
const socket = io('http://localhost:3001', {
  auth: {
    userId: 'user-123',
    username: 'TestUser'
  }
});

// Join room
socket.emit('join_room', { roomId: '1' });

// Send message
socket.emit('send_message', {
  roomId: '1',
  content: 'Hello from browser!',
  userId: 'user-123',
  username: 'TestUser'
});

// Listen for messages
socket.on('message', (msg) => console.log('New message:', msg));
```

## 🎯 Default Rooms

The backend comes with 3 pre-configured rooms:
1. **General** - General discussion for everyone
2. **Random** - Random chit-chat and off-topic conversations
3. **Tech Talk** - Discuss technology, programming, and development

## ⚡ Environment Variables

The `.env` file is already created with default values:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=*

# Database (automatically set for Docker)
DB_HOST=localhost      # Use 'postgres' in Docker
DB_PORT=5432
DB_USER=chatuser
DB_PASSWORD=chatpassword
DB_NAME=chatdb
```

For production, update these values:

```env
CORS_ORIGIN=https://yourdomain.com
DB_PASSWORD=strong_secure_password
```

## 🛠️ Project Structure

```
chat-backend/
├── src/
│   ├── index.ts               # Main server
│   ├── types/index.ts         # TypeScript types
│   ├── routes/rooms.ts        # REST API routes
│   ├── services/
│   │   ├── database.ts        # PostgreSQL connection
│   │   └── storage.ts         # Storage service
│   └── socket/handlers.ts     # Socket.IO handlers
├── init.sql                   # Database schema
├── Dockerfile
├── docker-compose.yml         # Includes PostgreSQL
└── .env
```

## 💾 Data Persistence

Your data is now **saved in PostgreSQL**!

✅ **Persistent (survives restart):**
- All chat rooms
- All messages
- Room metadata

❌ **Not persistent (in-memory):**
- Active users per room
- Current socket connections

To view your data:
```bash
# Using Docker
docker exec -it chat-postgres psql -U chatuser chatdb
SELECT * FROM rooms;
SELECT * FROM messages;
```

## 🔥 Hot Tips

1. **Port already in use?** Change `PORT` in `.env` file
2. **CORS errors?** Update `CORS_ORIGIN` in `.env`
3. **Database connection failed?** Check if PostgreSQL is running
4. **Need more rooms?** Use POST `/api/rooms` to create new ones
5. **Want to reset data?** Run `docker-compose down -v` then `docker-compose up -d`
6. **Production ready?** Use Docker Compose for deployment

## 📞 Need Help?

- Check logs: `npm run dev` or `docker-compose logs -f`
- Database logs: `docker-compose logs postgres`
- Read full docs: [README.md](./README.md)
- Database guide: [DATABASE.md](./DATABASE.md)
- Deployment guide: [DEPLOYMENT.md](./DEPLOYMENT.md)
