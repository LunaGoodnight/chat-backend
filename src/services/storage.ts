import { ChatRoom, Message, SocketUser } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { db } from './database';

// Storage service with PostgreSQL
class StorageService {
  // Active users are kept in memory (transient data)
  private activeUsers: Map<string, SocketUser[]> = new Map();

  // Room operations
  async getAllRooms(): Promise<ChatRoom[]> {
    const result = await db.query(
      'SELECT id, name, description, created_at FROM rooms ORDER BY created_at ASC'
    );

    return result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      memberCount: this.activeUsers.get(row.id)?.length || 0,
    }));
  }

  async getRoom(roomId: string): Promise<ChatRoom | undefined> {
    const result = await db.query(
      'SELECT id, name, description, created_at FROM rooms WHERE id = $1',
      [roomId]
    );

    if (result.rows.length === 0) {
      return undefined;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      memberCount: this.activeUsers.get(row.id)?.length || 0,
    };
  }

  async createRoom(name: string, description?: string): Promise<ChatRoom> {
    const id = uuidv4();
    const createdAt = new Date();

    await db.query(
      'INSERT INTO rooms (id, name, description, created_at) VALUES ($1, $2, $3, $4)',
      [id, name, description, createdAt]
    );

    this.activeUsers.set(id, []);

    return {
      id,
      name,
      description,
      createdAt,
      memberCount: 0,
    };
  }

  // Message operations
  async getMessages(roomId: string): Promise<Message[]> {
    const result = await db.query(
      'SELECT id, room_id, user_id, username, content, timestamp FROM messages WHERE room_id = $1 ORDER BY timestamp ASC',
      [roomId]
    );

    return result.rows.map((row: any) => ({
      id: row.id,
      roomId: row.room_id,
      userId: row.user_id,
      username: row.username,
      content: row.content,
      timestamp: row.timestamp,
    }));
  }

  async addMessage(message: Omit<Message, 'id' | 'timestamp'>): Promise<Message> {
    const id = uuidv4();
    const timestamp = new Date();

    await db.query(
      'INSERT INTO messages (id, room_id, user_id, username, content, timestamp) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, message.roomId, message.userId, message.username, message.content, timestamp]
    );

    return {
      id,
      ...message,
      timestamp,
    };
  }

  // User operations (kept in memory as they're transient)
  addUserToRoom(roomId: string, user: SocketUser): void {
    const users = this.activeUsers.get(roomId) || [];

    // Remove user if already exists (in case of reconnection)
    const filteredUsers = users.filter((u) => u.userId !== user.userId);
    filteredUsers.push(user);

    this.activeUsers.set(roomId, filteredUsers);
  }

  removeUserFromRoom(roomId: string, socketId: string): SocketUser | undefined {
    const users = this.activeUsers.get(roomId) || [];
    const user = users.find((u) => u.socketId === socketId);

    if (user) {
      const filteredUsers = users.filter((u) => u.socketId !== socketId);
      this.activeUsers.set(roomId, filteredUsers);
    }

    return user;
  }

  removeUserFromAllRooms(socketId: string): void {
    this.activeUsers.forEach((users, roomId) => {
      const filteredUsers = users.filter((u) => u.socketId !== socketId);
      this.activeUsers.set(roomId, filteredUsers);
    });
  }

  getRoomUsers(roomId: string): SocketUser[] {
    return this.activeUsers.get(roomId) || [];
  }

  // Initialize active users map for all rooms
  async initializeActiveUsers(): Promise<void> {
    const rooms = await this.getAllRooms();
    rooms.forEach((room) => {
      if (!this.activeUsers.has(room.id)) {
        this.activeUsers.set(room.id, []);
      }
    });
  }
}

export const storage = new StorageService();
