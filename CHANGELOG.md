# Changelog

## [1.1.0] - PostgreSQL Integration

### ✨ Major Features Added

#### Database Integration
- **PostgreSQL 16** integrated for persistent data storage
- Connection pooling (max 20 connections) for optimal performance
- Automatic database initialization with default data
- Data now persists across server restarts

#### What Changed

**Before (v1.0.0):**
- ❌ In-memory storage only
- ❌ Data lost on restart
- ❌ No persistence

**After (v1.1.0):**
- ✅ PostgreSQL database
- ✅ All messages saved permanently
- ✅ Rooms saved in database
- ✅ Data survives server restarts
- ✅ Optimized database queries with indexes

### 📁 Files Added

1. **src/services/database.ts** - PostgreSQL connection service with pooling
2. **init.sql** - Database schema and initialization script
3. **DATABASE.md** - Complete database documentation
4. **CHANGELOG.md** - This file

### 📝 Files Modified

1. **package.json** - Added `pg` and `@types/pg` dependencies
2. **docker-compose.yml** - Added PostgreSQL service with health checks
3. **src/services/storage.ts** - Updated to use PostgreSQL
4. **src/routes/rooms.ts** - Made routes async for database operations
5. **src/socket/handlers.ts** - Updated message handling to save to database
6. **src/index.ts** - Added database connection on startup
7. **.env** and **.env.example** - Added database configuration
8. **README.md** - Updated documentation
9. **QUICKSTART.md** - Updated with PostgreSQL instructions

### 🗄️ Database Schema

#### Tables Created

**rooms**
- `id` (VARCHAR) - Primary key
- `name` (VARCHAR) - Room name
- `description` (TEXT) - Optional description
- `created_at` (TIMESTAMP) - Creation time

**messages**
- `id` (VARCHAR) - Primary key
- `room_id` (VARCHAR) - Foreign key to rooms
- `user_id` (VARCHAR) - User who sent message
- `username` (VARCHAR) - Username
- `content` (TEXT) - Message content
- `timestamp` (TIMESTAMP) - Message time

#### Indexes
- `idx_messages_room_id` - Fast room lookups
- `idx_messages_timestamp` - Time-based queries
- `idx_messages_room_timestamp` - Combined optimization

### 🚀 Default Data

Three default rooms are created automatically:
1. **General** (ID: 1) - General discussion
2. **Random** (ID: 2) - Random chit-chat
3. **Tech Talk** (ID: 3) - Technology discussions

### 💾 Data Persistence

**Persistent (saved in database):**
- ✅ Chat rooms
- ✅ All messages
- ✅ Room metadata

**Transient (in-memory):**
- Active users per room
- Socket connections

### 🐳 Docker Changes

**New Service:**
```yaml
postgres:
  image: postgres:16-alpine
  volumes:
    - postgres-data:/var/lib/postgresql/data
```

**New Volume:**
```yaml
volumes:
  postgres-data:
```

### 📦 Dependencies Added

```json
{
  "dependencies": {
    "pg": "^8.11.3"
  },
  "devDependencies": {
    "@types/pg": "^8.10.9"
  }
}
```

### 🔧 Environment Variables

New variables:
```env
DB_HOST=localhost      # Database host
DB_PORT=5432          # PostgreSQL port
DB_USER=chatuser      # Database username
DB_PASSWORD=chatpassword  # Database password
DB_NAME=chatdb        # Database name
```

### ⚡ Performance Improvements

1. **Connection Pooling** - Reuses database connections
2. **Optimized Indexes** - Fast message retrieval
3. **Parameterized Queries** - Protection against SQL injection
4. **Efficient Queries** - Only fetch needed data

### 🔒 Security Improvements

1. **SQL Injection Protection** - Using parameterized queries
2. **Isolated Database** - Running in Docker network
3. **Health Checks** - Automatic database monitoring
4. **Graceful Shutdown** - Proper connection cleanup

### 📖 Documentation Added

1. **DATABASE.md** - Complete database guide
   - Schema documentation
   - Backup/restore procedures
   - Query optimization
   - Troubleshooting
   - Performance tuning

2. **Updated QUICKSTART.md**
   - Docker-first approach
   - Database setup instructions
   - Data persistence information

3. **Updated README.md**
   - PostgreSQL integration details
   - Updated tech stack
   - Storage section rewritten

### 🚀 Migration Guide

For existing users:

1. **Pull latest code**
2. **Install new dependencies:**
   ```bash
   npm install
   ```

3. **Start with Docker (recommended):**
   ```bash
   docker-compose up -d
   ```

   Or **setup local PostgreSQL:**
   ```bash
   psql -U postgres
   CREATE DATABASE chatdb;
   CREATE USER chatuser WITH PASSWORD 'chatpassword';
   GRANT ALL PRIVILEGES ON DATABASE chatdb TO chatuser;
   \q
   psql -U chatuser -d chatdb -f init.sql
   ```

4. **Rebuild:**
   ```bash
   npm run build
   ```

5. **Start server:**
   ```bash
   npm run dev
   ```

### 🐛 Bug Fixes

- Fixed TypeScript return type errors in route handlers
- Added proper async/await handling
- Improved error handling for database operations

### 💡 Breaking Changes

None! The API remains the same. Existing clients don't need changes.

### 🎯 Next Steps (Future Enhancements)

Possible future improvements:
- [ ] User authentication and authorization
- [ ] Message pagination
- [ ] File/image uploads
- [ ] Message editing and deletion
- [ ] User profiles
- [ ] Private messaging
- [ ] Redis caching layer
- [ ] Full-text search for messages
- [ ] Message reactions
- [ ] Typing indicators

### 🙏 Acknowledgments

This update brings production-ready database persistence to the chat backend, making it suitable for real-world deployment!

---

## [1.0.0] - Initial Release

- Express REST API
- Socket.IO real-time messaging
- In-memory storage
- Docker support
- TypeScript
- Basic CORS support
