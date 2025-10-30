import { Server, Socket } from 'socket.io';
import { storage } from '../services/storage';

interface JoinRoomPayload {
  roomId: string;
}

interface SendMessagePayload {
  roomId: string;
  content: string;
  userId: string;
  username: string;
}

interface LeaveRoomPayload {
  roomId: string;
}

export const setupSocketHandlers = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    const { userId, username } = socket.handshake.auth;

    console.log(`User connected: ${username} (${userId}), socket: ${socket.id}`);

    // Handle joining a room
    socket.on('join_room', (payload: JoinRoomPayload) => {
      const { roomId } = payload;

      console.log(`${username} joining room: ${roomId}`);

      // Join the socket room
      socket.join(roomId);

      // Add user to room in storage
      storage.addUserToRoom(roomId, {
        userId,
        username,
        socketId: socket.id,
      });

      // Notify others in the room
      socket.to(roomId).emit('user_joined', { username });

      console.log(`${username} joined room: ${roomId}`);
    });

    // Handle sending a message
    socket.on('send_message', async (payload: SendMessagePayload) => {
      const { roomId, content, userId, username } = payload;

      console.log(`Message from ${username} in room ${roomId}: ${content}`);

      try {
        // Save message to storage
        const message = await storage.addMessage({
          roomId,
          content,
          userId,
          username,
        });

        // Broadcast message to all users in the room (including sender)
        io.to(roomId).emit('message', message);
      } catch (error) {
        console.error('Error saving message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle leaving a room
    socket.on('leave_room', (payload: LeaveRoomPayload) => {
      const { roomId } = payload;

      console.log(`${username} leaving room: ${roomId}`);

      // Leave the socket room
      socket.leave(roomId);

      // Remove user from room in storage
      const user = storage.removeUserFromRoom(roomId, socket.id);

      // Notify others in the room
      if (user) {
        socket.to(roomId).emit('user_left', { username: user.username });
      }

      console.log(`${username} left room: ${roomId}`);
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${username} (${userId}), socket: ${socket.id}`);

      // Remove user from all rooms
      storage.removeUserFromAllRooms(socket.id);

      // Get all rooms the socket was in
      const rooms = Array.from(socket.rooms);

      // Notify all rooms
      rooms.forEach((roomId) => {
        if (roomId !== socket.id) {
          // Don't notify the user's own room
          socket.to(roomId).emit('user_left', { username });
        }
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for ${username}:`, error);
    });
  });

  console.log('Socket.IO handlers set up successfully');
};
