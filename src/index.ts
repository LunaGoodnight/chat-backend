import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import roomsRouter from './routes/rooms';
import { setupSocketHandlers } from './socket/handlers';
import { db } from './services/database';
import { storage } from './services/storage';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);

// Configure CORS
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Socket.IO setup with CORS
const io = new Server(httpServer, {
  cors: corsOptions,
});

// API Routes
app.use('/api/rooms', roomsRouter);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'Chat Backend API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      rooms: '/api/rooms',
      roomDetails: '/api/rooms/:roomId',
      messages: '/api/rooms/:roomId/messages',
    },
  });
});

// Initialize database and start server
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Connect to database
    await db.connect();

    // Initialize storage (create active users map for all rooms)
    await storage.initializeActiveUsers();

    // Setup Socket.IO handlers
    setupSocketHandlers(io);

    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════╗
║   Chat Backend Server is running!     ║
╠═══════════════════════════════════════╣
║  Port: ${PORT}                         ║
║  Environment: ${process.env.NODE_ENV || 'development'}              ║
║  CORS Origin: ${process.env.CORS_ORIGIN || '*'}          ║
║  Database: PostgreSQL (Connected)     ║
╚═══════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  httpServer.close(async () => {
    console.log('HTTP server closed');
    await db.disconnect();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  httpServer.close(async () => {
    console.log('HTTP server closed');
    await db.disconnect();
    process.exit(0);
  });
});
