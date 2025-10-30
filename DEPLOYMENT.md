# Deployment Guide

This guide covers deployment of the chat backend with **PostgreSQL database** for persistent storage.

**What's Included:**
- Express backend server
- PostgreSQL 16 database
- Docker containerization
- Persistent data storage
- Automated database initialization

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Start development server with hot reload
npm run dev
```

The server will start on `http://localhost:3001`

### Docker Deployment

#### Option 1: Docker Compose (Recommended)

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Rebuild after changes
docker-compose up -d --build
```

#### Option 2: Docker CLI

```bash
# Build image
docker build -t chat-backend .

# Run container
docker run -d \
  --name chat-backend \
  -p 3001:3001 \
  -e NODE_ENV=production \
  -e CORS_ORIGIN=* \
  chat-backend

# View logs
docker logs -f chat-backend

# Stop and remove
docker stop chat-backend && docker rm chat-backend
```

## VPS Deployment

### Prerequisites

- Docker and Docker Compose installed on VPS
- SSH access to VPS
- Git installed (optional, for cloning)

### Step-by-Step Deployment

1. **SSH into your VPS**

```bash
ssh user@your-vps-ip
```

2. **Clone or upload the project**

```bash
# Option A: Clone from repository
git clone <your-repo-url> chat-backend
cd chat-backend

# Option B: Upload via SCP
# On your local machine:
scp -r /path/to/chat-backend user@your-vps-ip:/path/on/vps/
```

3. **Configure environment variables**

```bash
# Copy and edit .env file
cp .env.example .env
nano .env
```

Set your production values:
```env
PORT=3001
NODE_ENV=production
CORS_ORIGIN=https://your-frontend-domain.com

# Database configuration (Docker Compose handles these automatically)
DB_HOST=postgres
DB_PORT=5432
DB_USER=chatuser
DB_PASSWORD=change_this_to_strong_password
DB_NAME=chatdb
```

**Important:** Change the database password for production!

4. **Build and run with Docker Compose**

```bash
docker-compose up -d --build
```

5. **Verify deployment**

```bash
# Check if containers are running (should see 2: backend + postgres)
docker-compose ps

# Check logs
docker-compose logs -f

# Check backend logs only
docker-compose logs -f chat-backend

# Check database logs
docker-compose logs -f postgres

# Test health endpoint
curl http://localhost:3001/health

# Test API
curl http://localhost:3001/api/rooms
```

### Database Management

#### Data Persistence

Your PostgreSQL data is stored in a Docker volume named `postgres-data`. This means:
- ✅ Data persists when you restart containers
- ✅ Messages and rooms are saved permanently
- ❌ Data is deleted if you run `docker-compose down -v` (removes volumes)

#### Database Backup

**Create a backup:**
```bash
# Backup to SQL file
docker exec chat-postgres pg_dump -U chatuser chatdb > backup_$(date +%Y%m%d_%H%M%S).sql

# Backup with compression
docker exec chat-postgres pg_dump -U chatuser chatdb | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

**Restore from backup:**
```bash
# Restore from SQL file
docker exec -i chat-postgres psql -U chatuser chatdb < backup.sql

# Restore from compressed backup
gunzip -c backup.sql.gz | docker exec -i chat-postgres psql -U chatuser chatdb
```

**Automated backups (recommended):**
```bash
# Add to crontab for daily backups at 2 AM
crontab -e

# Add this line:
0 2 * * * cd /path/to/chat-backend && docker exec chat-postgres pg_dump -U chatuser chatdb | gzip > backups/backup_$(date +\%Y\%m\%d).sql.gz
```

#### Database Access

**Connect to database:**
```bash
# Interactive PostgreSQL shell
docker exec -it chat-postgres psql -U chatuser chatdb

# View all rooms
docker exec -it chat-postgres psql -U chatuser chatdb -c "SELECT * FROM rooms;"

# View recent messages
docker exec -it chat-postgres psql -U chatuser chatdb -c "SELECT * FROM messages ORDER BY timestamp DESC LIMIT 10;"

# Count total messages
docker exec -it chat-postgres psql -U chatuser chatdb -c "SELECT COUNT(*) FROM messages;"
```

For more database operations, see [DATABASE.md](./DATABASE.md)

### Port Configuration

The backend runs on port 3001 by default. You have several options:

#### Option 1: Keep default port (3001)
No changes needed. Access at `http://your-vps-ip:3001`

#### Option 2: Change port via environment variable
Edit `docker-compose.yml`:
```yaml
ports:
  - "YOUR_DESIRED_PORT:3001"
```

#### Option 3: Use reverse proxy (Recommended for production)
See "Reverse Proxy Setup" section below.

## Reverse Proxy Setup

### Nginx Configuration

1. **Install Nginx** (if not already installed)

```bash
sudo apt update
sudo apt install nginx
```

2. **Create Nginx configuration**

```bash
sudo nano /etc/nginx/sites-available/chat-backend
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;  # Change to your domain

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Socket.IO support
        proxy_set_header Connection "upgrade";
        proxy_set_header Upgrade $http_upgrade;
    }
}
```

3. **Enable the site**

```bash
sudo ln -s /etc/nginx/sites-available/chat-backend /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

4. **Configure HTTPS with Let's Encrypt** (Recommended)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

5. **Update CORS origin in backend**

Edit `.env`:
```env
CORS_ORIGIN=https://your-frontend-domain.com
```

Restart the backend:
```bash
docker-compose restart
```

### Traefik Configuration

If you're using Traefik, add labels to `docker-compose.yml`:

```yaml
version: '3.8'

services:
  chat-backend:
    build: .
    container_name: chat-backend
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=3001
      - CORS_ORIGIN=${CORS_ORIGIN:-*}
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.chat-backend.rule=Host(`api.yourdomain.com`)"
      - "traefik.http.routers.chat-backend.entrypoints=websecure"
      - "traefik.http.routers.chat-backend.tls.certresolver=letsencrypt"
      - "traefik.http.services.chat-backend.loadbalancer.server.port=3001"
    networks:
      - traefik-network
      - chat-network

networks:
  traefik-network:
    external: true
  chat-network:
    driver: bridge
```

## Multiple Instances / Load Balancing

For handling more traffic, you can run multiple instances:

1. **Update docker-compose.yml**

```yaml
version: '3.8'

services:
  chat-backend-1:
    build: .
    container_name: chat-backend-1
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=3001
    networks:
      - chat-network

  chat-backend-2:
    build: .
    container_name: chat-backend-2
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=3001
    networks:
      - chat-network

  nginx-lb:
    image: nginx:alpine
    container_name: chat-nginx-lb
    ports:
      - "3001:80"
    volumes:
      - ./nginx-lb.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - chat-backend-1
      - chat-backend-2
    networks:
      - chat-network

networks:
  chat-network:
    driver: bridge
```

2. **Create nginx-lb.conf**

```nginx
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server chat-backend-1:3001;
        server chat-backend-2:3001;
    }

    server {
        listen 80;

        location / {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
```

**Note:** For Socket.IO with multiple instances, you need Redis adapter. See "Scaling" section in README.md.

## Monitoring and Maintenance

### View Logs

```bash
# Real-time logs
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail=100

# Specific service logs
docker logs chat-backend
```

### Restart Service

```bash
docker-compose restart
```

### Update Deployment

```bash
# Pull latest changes (if using git)
git pull

# Rebuild and restart
docker-compose up -d --build
```

### Backup and Restore

Since this uses in-memory storage, no backup is needed. For database integration:

```bash
# Example for MongoDB backup
docker exec chat-mongo mongodump --out /backup

# Example for PostgreSQL backup
docker exec chat-postgres pg_dump -U user dbname > backup.sql
```

## Troubleshooting

### Container won't start

```bash
# Check container status
docker-compose ps

# View detailed logs
docker-compose logs

# Check for port conflicts
sudo netstat -tulpn | grep 3001
```

### Connection refused

1. Check if container is running: `docker-compose ps`
2. Check if port is exposed: `docker-compose port chat-backend 3001`
3. Check firewall: `sudo ufw status`
4. Allow port if needed: `sudo ufw allow 3001`

### CORS errors

Update `.env` file with correct frontend origin:
```env
CORS_ORIGIN=https://your-frontend-domain.com
```

Then restart:
```bash
docker-compose restart
```

### Socket.IO connection issues

1. Ensure WebSocket support in reverse proxy (see Nginx config above)
2. Check CORS settings
3. Verify frontend is using correct backend URL

### Database connection issues

**Problem:** Backend can't connect to PostgreSQL

**Solutions:**

1. **Check if PostgreSQL container is running:**
   ```bash
   docker-compose ps
   # Should show both chat-backend and chat-postgres as "Up"
   ```

2. **Check PostgreSQL logs:**
   ```bash
   docker-compose logs postgres
   ```

3. **Verify database is healthy:**
   ```bash
   docker exec chat-postgres pg_isready -U chatuser
   # Should output: "accepting connections"
   ```

4. **Test database connection:**
   ```bash
   docker exec -it chat-postgres psql -U chatuser chatdb -c "SELECT 1;"
   ```

5. **Check environment variables:**
   ```bash
   # Make sure DB_HOST=postgres (not localhost) when using Docker
   docker-compose config | grep DB_
   ```

6. **Restart containers in correct order:**
   ```bash
   docker-compose down
   docker-compose up -d
   # PostgreSQL starts first, backend waits for it to be healthy
   ```

**Problem:** Data not persisting

**Solutions:**

1. **Check if volume exists:**
   ```bash
   docker volume ls | grep postgres-data
   ```

2. **Don't use `-v` flag when stopping:**
   ```bash
   # WRONG (deletes data):
   docker-compose down -v

   # CORRECT (keeps data):
   docker-compose down
   ```

3. **Verify data is being saved:**
   ```bash
   docker exec -it chat-postgres psql -U chatuser chatdb -c "SELECT COUNT(*) FROM messages;"
   ```

For more database troubleshooting, see [DATABASE.md](./DATABASE.md)

## Environment-Specific Configurations

### Development
```env
NODE_ENV=development
PORT=3001
CORS_ORIGIN=*

# Database (local)
DB_HOST=localhost
DB_PORT=5432
DB_USER=chatuser
DB_PASSWORD=chatpassword
DB_NAME=chatdb
```

### Staging
```env
NODE_ENV=staging
PORT=3001
CORS_ORIGIN=https://staging.yourdomain.com

# Database (Docker)
DB_HOST=postgres
DB_PORT=5432
DB_USER=chatuser
DB_PASSWORD=staging_secure_password
DB_NAME=chatdb_staging
```

### Production
```env
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://yourdomain.com

# Database (Docker or managed service)
DB_HOST=postgres  # or your managed DB host
DB_PORT=5432
DB_USER=chatuser
DB_PASSWORD=production_very_secure_password
DB_NAME=chatdb_prod
```

**Security Note:** Always use strong, unique passwords for production databases!

## Updating Frontend Configuration

After deploying the backend, update your frontend `.env.local`:

```env
NEXT_PUBLIC_SOCKET_URL=http://your-vps-ip:3001
NEXT_PUBLIC_API_URL=http://your-vps-ip:3001/api
```

Or with domain and HTTPS:

```env
NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

## Security Checklist

- [ ] Change default ports if needed
- [ ] Set specific CORS origin (not `*`)
- [ ] Enable HTTPS with SSL certificate
- [ ] Configure firewall (ufw/iptables)
- [ ] Keep Docker images updated
- [ ] Use environment variables for secrets
- [ ] Enable rate limiting (see README.md)
- [ ] Implement authentication
- [ ] Regular security audits with `npm audit`

## Performance Optimization

1. **Enable compression in Nginx**
2. **Use Redis for Socket.IO adapter** (for multiple instances)
3. **Implement database connection pooling**
4. **Add caching layer** (Redis)
5. **Use CDN for static assets**
6. **Monitor with tools like** Prometheus, Grafana

## Support

For issues or questions:
- Check logs: `docker-compose logs -f`
- Review README.md for API documentation
- Open an issue in the repository
