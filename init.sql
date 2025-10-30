-- Chat Application Database Schema

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(255) PRIMARY KEY,
    room_id VARCHAR(255) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    username VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
CREATE INDEX IF NOT EXISTS idx_messages_room_timestamp ON messages(room_id, timestamp);

-- Insert default rooms
INSERT INTO rooms (id, name, description, created_at) VALUES
    ('1', 'General', 'General discussion for everyone', CURRENT_TIMESTAMP),
    ('2', 'Random', 'Random chit-chat and off-topic conversations', CURRENT_TIMESTAMP),
    ('3', 'Tech Talk', 'Discuss technology, programming, and development', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Create a function to get room member count (active users will be tracked separately)
-- This is a placeholder - in production, you'd track active users in a separate table or Redis
