# Database Documentation

## PostgreSQL Integration

The chat backend now uses **PostgreSQL** for persistent data storage. All messages and rooms are stored in the database and will persist across server restarts.

## Database Schema

### Tables

#### `rooms`
Stores chat room information.

| Column | Type | Description |
|--------|------|-------------|
| `id` | VARCHAR(255) | Primary key, unique room ID |
| `name` | VARCHAR(255) | Room name (NOT NULL) |
| `description` | TEXT | Room description (optional) |
| `created_at` | TIMESTAMP | Creation timestamp |

#### `messages`
Stores all chat messages.

| Column | Type | Description |
|--------|------|-------------|
| `id` | VARCHAR(255) | Primary key, unique message ID |
| `room_id` | VARCHAR(255) | Foreign key to rooms table |
| `user_id` | VARCHAR(255) | User ID who sent the message |
| `username` | VARCHAR(255) | Username of sender |
| `content` | TEXT | Message content (NOT NULL) |
| `timestamp` | TIMESTAMP | Message timestamp |

### Indexes

- `idx_messages_room_id` - Fast lookups by room
- `idx_messages_timestamp` - Fast lookups by time
- `idx_messages_room_timestamp` - Optimized room message queries

### Default Data

The database is initialized with 3 default rooms:
1. **General** (ID: `1`) - General discussion
2. **Random** (ID: `2`) - Random chit-chat
3. **Tech Talk** (ID: `3`) - Technology discussions

## Connection Configuration

### Environment Variables

```env
DB_HOST=localhost        # Database host (use 'postgres' in Docker)
DB_PORT=5432            # PostgreSQL port
DB_USER=chatuser        # Database username
DB_PASSWORD=chatpassword # Database password
DB_NAME=chatdb          # Database name
```

### Local Development

For local development without Docker, you need PostgreSQL installed:

```bash
# macOS (Homebrew)
brew install postgresql
brew services start postgresql

# Ubuntu/Debian
sudo apt-get install postgresql
sudo systemctl start postgresql

# Create database and user
psql -U postgres
CREATE DATABASE chatdb;
CREATE USER chatuser WITH PASSWORD 'chatpassword';
GRANT ALL PRIVILEGES ON DATABASE chatdb TO chatuser;
\q

# Run the initialization script
psql -U chatuser -d chatdb -f init.sql
```

### Docker Development

Docker Compose automatically sets up PostgreSQL:

```bash
docker-compose up -d
```

The `init.sql` script runs automatically on first start.

## Database Connection

### Connection Pool

The application uses a connection pool with the following settings:

- **Max connections**: 20
- **Idle timeout**: 30 seconds
- **Connection timeout**: 2 seconds

### Health Check

The health endpoint checks database connectivity:

```bash
curl http://localhost:3001/health
```

## Data Persistence

### What's Stored in Database

✅ **Persistent (saved in PostgreSQL):**
- Chat rooms
- All messages
- Room metadata (name, description, creation date)

❌ **Not Persistent (in-memory):**
- Active users per room
- Socket connections
- Real-time presence data

Active users are tracked in memory because they're transient. When a user disconnects, they're removed from the active users list.

## Backup and Restore

### Backup

#### Using Docker

```bash
# Backup database
docker exec chat-postgres pg_dump -U chatuser chatdb > backup.sql

# Or with compression
docker exec chat-postgres pg_dump -U chatuser chatdb | gzip > backup.sql.gz
```

#### Using Local PostgreSQL

```bash
pg_dump -U chatuser chatdb > backup.sql
```

### Restore

#### Using Docker

```bash
# Restore from backup
docker exec -i chat-postgres psql -U chatuser chatdb < backup.sql

# Or from compressed backup
gunzip -c backup.sql.gz | docker exec -i chat-postgres psql -U chatuser chatdb
```

#### Using Local PostgreSQL

```bash
psql -U chatuser chatdb < backup.sql
```

## Database Management

### View Data

#### Using Docker

```bash
# Connect to database
docker exec -it chat-postgres psql -U chatuser chatdb

# Common queries
SELECT * FROM rooms;
SELECT * FROM messages WHERE room_id = '1' ORDER BY timestamp DESC LIMIT 10;
SELECT COUNT(*) FROM messages;
```

#### Using Local PostgreSQL

```bash
psql -U chatuser chatdb
```

### Clear Data

```sql
-- Clear all messages
TRUNCATE messages CASCADE;

-- Clear all rooms (will also clear messages due to CASCADE)
TRUNCATE rooms CASCADE;

-- Reset to default rooms
\i init.sql
```

### View Statistics

```sql
-- Total messages per room
SELECT
    r.name,
    COUNT(m.id) as message_count
FROM rooms r
LEFT JOIN messages m ON r.id = m.room_id
GROUP BY r.id, r.name;

-- Messages per user
SELECT
    username,
    COUNT(*) as message_count
FROM messages
GROUP BY username
ORDER BY message_count DESC;

-- Recent activity
SELECT
    r.name as room,
    m.username,
    m.content,
    m.timestamp
FROM messages m
JOIN rooms r ON m.room_id = r.id
ORDER BY m.timestamp DESC
LIMIT 20;
```

## Troubleshooting

### Connection Refused

**Problem**: Cannot connect to database

**Solutions**:
1. Check if PostgreSQL is running:
   ```bash
   docker-compose ps  # For Docker
   brew services list  # For macOS
   systemctl status postgresql  # For Linux
   ```

2. Verify connection settings in `.env`

3. Check logs:
   ```bash
   docker-compose logs postgres  # For Docker
   tail -f /var/log/postgresql/postgresql.log  # For Linux
   ```

### Database Not Initialized

**Problem**: Tables don't exist

**Solution**:
```bash
# For Docker (recreate)
docker-compose down -v  # Remove volumes
docker-compose up -d

# For local PostgreSQL
psql -U chatuser chatdb -f init.sql
```

### Too Many Connections

**Problem**: "too many clients already" error

**Solution**:
1. Increase PostgreSQL `max_connections` setting
2. Reduce connection pool size in `src/services/database.ts`
3. Check for connection leaks

### Data Not Persisting

**Problem**: Data disappears after restart

**Checklist**:
- ✅ Using Docker volumes (check `docker-compose.yml`)
- ✅ Not using `-v` flag when running `docker-compose down`
- ✅ Database connection successful (check logs)
- ✅ No errors during message save (check server logs)

## Performance Optimization

### Indexes

The schema includes optimized indexes for:
- Fast message retrieval by room
- Efficient timestamp-based queries
- Combined room + timestamp lookups

### Query Optimization

```sql
-- Add index for specific query patterns
CREATE INDEX idx_messages_user_id ON messages(user_id);

-- Analyze query performance
EXPLAIN ANALYZE
SELECT * FROM messages
WHERE room_id = '1'
ORDER BY timestamp DESC
LIMIT 50;
```

### Connection Pooling

The connection pool is configured for optimal performance. Adjust in `src/services/database.ts` if needed:

```typescript
const config = {
  max: 20,  // Increase for more concurrent users
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};
```

## Scaling

For production at scale, consider:

1. **Read Replicas**: For read-heavy workloads
2. **Connection Pooling**: Use PgBouncer for better connection management
3. **Partitioning**: Partition messages table by date
4. **Archiving**: Move old messages to archive table
5. **Caching**: Use Redis for frequently accessed data

## Migration to Other Databases

The storage service (`src/services/storage.ts`) is abstracted. To migrate to another database:

1. Create a new service implementing the same interface
2. Update the database queries
3. Create appropriate schema/migrations
4. Update `docker-compose.yml`

Example databases:
- MySQL/MariaDB
- MongoDB
- SQLite
- CockroachDB

## Security Best Practices

1. **Change default credentials** in `.env`
2. **Use strong passwords** for production
3. **Enable SSL** for database connections
4. **Limit database user permissions**
5. **Regular backups** (automated)
6. **Monitor for SQL injection** (we use parameterized queries)
7. **Network isolation** (use private networks in production)

## Environment-Specific Settings

### Development
```env
DB_HOST=localhost
DB_USER=chatuser
DB_PASSWORD=chatpassword
```

### Docker
```env
DB_HOST=postgres  # Container name
DB_USER=chatuser
DB_PASSWORD=chatpassword
```

### Production
```env
DB_HOST=your-db-host.com
DB_USER=prod_chatuser
DB_PASSWORD=strong_random_password_here
DB_NAME=chatdb_prod
# Consider using connection string for managed databases
```

## Monitoring

### Database Size

```sql
-- Database size
SELECT pg_size_pretty(pg_database_size('chatdb'));

-- Table sizes
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Active Connections

```sql
SELECT * FROM pg_stat_activity WHERE datname = 'chatdb';
```

### Query Performance

```sql
-- Slow queries
SELECT
    query,
    calls,
    total_time,
    mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

## Support

For database-related issues:
1. Check server logs: `npm run dev` or `docker-compose logs`
2. Check PostgreSQL logs: `docker-compose logs postgres`
3. Review this documentation
4. Check PostgreSQL documentation: https://www.postgresql.org/docs/
