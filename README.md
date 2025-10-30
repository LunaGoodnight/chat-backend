# Chat Backend API

A real-time chat application backend built with Express, Socket.IO, PostgreSQL, and TypeScript.

## Features

- RESTful API for chat rooms and messages
- Real-time communication using Socket.IO
- **PostgreSQL database** for persistent storage
- TypeScript for type safety
- Docker support for easy deployment
- Connection pooling for optimal performance
- CORS support
- Health check endpoint
- Graceful shutdown

## Tech Stack

- **Node.js** - Runtime environment
- **Express** - Web framework
- **Socket.IO** - Real-time bidirectional communication
- **PostgreSQL** - Database for persistent storage
- **TypeScript** - Type safety
- **Docker** - Containerization

## Prerequisites

- Node.js 18+ (or Docker)
- PostgreSQL 16+ (or use Docker Compose)
- npm or yarn

## Project Structure

```
chat-backend/
├── src/
│   ├── index.ts              # Main server file
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   ├── routes/
│   │   └── rooms.ts          # REST API routes
│   ├── services/
│   │   ├── database.ts       # PostgreSQL connection service
│   │   └── storage.ts        # Storage service with PostgreSQL
│   └── socket/
│       └── handlers.ts       # Socket.IO event handlers
├── Dockerfile                # Docker configuration
├── docker-compose.yml        # Docker Compose with PostgreSQL
├── init.sql                  # Database initialization script
├── tsconfig.json            # TypeScript configuration
├── package.json             # Dependencies and scripts
├── .env.example             # Environment variables template
├── README.md                # This file
├── DATABASE.md              # Database documentation
├── DEPLOYMENT.md            # Deployment guide
└── QUICKSTART.md            # Quick start guide
```

## Installation

### Local Development

1. Clone the repository and navigate to the backend directory:

```bash
cd chat-backend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

4. Start the development server:

```bash
npm run dev
```

The server will start on `http://localhost:3001`

### Docker Deployment

1. Build and run with Docker Compose:

```bash
docker-compose up -d
```

2. To rebuild after changes:

```bash
docker-compose up -d --build
```

3. To stop the container:

```bash
docker-compose down
```

### Using Docker Directly

1. Build the image:

```bash
docker build -t chat-backend .
```

2. Run the container:

```bash
docker run -d \
  -p 3001:3001 \
  -e CORS_ORIGIN=* \
  --name chat-backend \
  chat-backend
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment mode | `development` |
| `CORS_ORIGIN` | Allowed CORS origins | `*` |

## API Endpoints

### REST API

#### GET `/health`
Health check endpoint

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### GET `/api/rooms`
Get all chat rooms

**Response:**
```json
[
  {
    "id": "1",
    "name": "General",
    "description": "General discussion for everyone",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "memberCount": 5
  }
]
```

#### GET `/api/rooms/:roomId`
Get specific room details

**Response:**
```json
{
  "id": "1",
  "name": "General",
  "description": "General discussion for everyone",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "memberCount": 5
}
```

#### GET `/api/rooms/:roomId/messages`
Get all messages in a room

**Response:**
```json
[
  {
    "id": "msg-123",
    "roomId": "1",
    "userId": "user-456",
    "username": "John",
    "content": "Hello, world!",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
]
```

#### POST `/api/rooms`
Create a new chat room (optional feature)

**Request Body:**
```json
{
  "name": "New Room",
  "description": "Room description"
}
```

**Response:**
```json
{
  "id": "4",
  "name": "New Room",
  "description": "Room description",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "memberCount": 0
}
```

### Socket.IO Events

#### Client → Server

**`join_room`**
Join a chat room

Payload:
```json
{
  "roomId": "1"
}
```

**`send_message`**
Send a message to a room

Payload:
```json
{
  "roomId": "1",
  "content": "Hello, world!",
  "userId": "user-123",
  "username": "John"
}
```

**`leave_room`**
Leave a chat room

Payload:
```json
{
  "roomId": "1"
}
```

#### Server → Client

**`message`**
Receive a new message

Payload:
```json
{
  "id": "msg-123",
  "roomId": "1",
  "userId": "user-456",
  "username": "John",
  "content": "Hello, world!",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**`user_joined`**
User joined the room

Payload:
```json
{
  "username": "John"
}
```

**`user_left`**
User left the room

Payload:
```json
{
  "username": "John"
}
```

## Connection Example

### Socket.IO Client Connection

```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001', {
  auth: {
    userId: 'user-123',
    username: 'John'
  }
});

// Join a room
socket.emit('join_room', { roomId: '1' });

// Send a message
socket.emit('send_message', {
  roomId: '1',
  content: 'Hello!',
  userId: 'user-123',
  username: 'John'
});

// Listen for messages
socket.on('message', (message) => {
  console.log('New message:', message);
});
```

## Production Deployment

### VPS Deployment with Docker

1. SSH into your VPS
2. Clone the repository
3. Create a `.env` file with production settings:

```bash
PORT=3001
NODE_ENV=production
CORS_ORIGIN=https://your-frontend-domain.com
```

4. Build and run with Docker Compose:

```bash
docker-compose up -d
```

5. The backend will be available on port 3001. You can use a reverse proxy (nginx/traefik) to expose it with a domain.

### Port Mapping

The default port is 3001. You can change it in the `.env` file or docker-compose.yml:

```yaml
ports:
  - "YOUR_PORT:3001"
```

## Development

### Build for Production

```bash
npm run build
```

### Start Production Build

```bash
npm start
```

### Linting

```bash
npm run lint
```

## Storage

The application uses **PostgreSQL** for persistent data storage:

✅ **Stored in Database (Persistent):**
- Chat rooms
- All messages
- Room metadata

💾 **In-Memory (Transient):**
- Active users per room
- Socket connections
- Real-time presence

**Database Features:**
- Connection pooling (max 20 connections)
- Automatic reconnection
- Optimized indexes for fast queries
- Transaction support
- Data persists across server restarts

See [DATABASE.md](./DATABASE.md) for detailed database documentation, including:
- Schema details
- Backup/restore procedures
- Query optimization
- Troubleshooting guide

## Scaling Considerations

For production with multiple instances:
- ✅ **Database**: PostgreSQL already integrated
- Use Redis adapter for Socket.IO to sync across instances
- Use load balancer (nginx, HAProxy)
- Consider read replicas for database
- Consider message queue (RabbitMQ, Kafka) for message processing
- Use Redis for caching frequently accessed data

## Health Monitoring

The `/health` endpoint can be used with monitoring tools like:
- Docker healthcheck (already configured)
- Kubernetes liveness/readiness probes
- External monitoring services (UptimeRobot, Pingdom)

## Security Recommendations

For production deployment:

1. **CORS**: Set specific origin instead of `*`
2. **Rate Limiting**: Implement rate limiting for API endpoints
3. **Authentication**: Add proper user authentication (JWT, OAuth)
4. **Input Validation**: Validate and sanitize all inputs
5. **HTTPS**: Use HTTPS in production
6. **Environment Variables**: Never commit `.env` files
7. **Helmet**: Add helmet.js for security headers
8. **WebSocket Security**: Implement proper Socket.IO authentication

## License

ISC

## Support

For issues or questions, please open an issue in the repository.
