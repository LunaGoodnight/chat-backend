import { Router, Request, Response } from 'express';
import { storage } from '../services/storage';

const router = Router();

// GET /api/rooms - Get all chat rooms
router.get('/', async (_req: Request, res: Response) => {
  try {
    const rooms = await storage.getAllRooms();
    res.json(rooms);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// GET /api/rooms/:roomId - Get room details
router.get('/:roomId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { roomId } = req.params;
    const room = await storage.getRoom(roomId);

    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    res.json(room);
  } catch (error) {
    console.error('Error fetching room:', error);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// GET /api/rooms/:roomId/messages - Get messages for a room
router.get('/:roomId/messages', async (req: Request, res: Response): Promise<void> => {
  try {
    const { roomId } = req.params;
    const room = await storage.getRoom(roomId);

    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const messages = await storage.getMessages(roomId);
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST /api/rooms - Create a new room (optional feature)
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description } = req.body;

    if (!name) {
      res.status(400).json({ error: 'Room name is required' });
      return;
    }

    const room = await storage.createRoom(name, description);
    res.status(201).json(room);
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

export default router;
