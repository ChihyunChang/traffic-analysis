# Docker Deployment Instructions

## Development Environment

### Prerequisites
- Docker 28.2.2+ installed
- Git access to the repository

### Running Development Environment

```bash
# Clone the repository
git clone http://192.168.2.116:7080/project/cenpro/traffic-train-analytics-ui.git
cd traffic-train-analytics-ui

# Run with Docker Compose V2 (note the space, not hyphen)
docker compose -f docker-compose.dev.yml up -d

# View logs
docker compose -f docker-compose.dev.yml logs -f

# Stop containers
docker compose -f docker-compose.dev.yml down
```

### Access
- Frontend: http://localhost:3000
- Backend API: Configure in `.env.development`

### Environment Variables
Edit `.env.development` to match your backend API:
```
VITE_API_BASE_URL=http://192.168.2.174:8000
VITE_WS_BASE_URL=ws://192.168.2.174:8000
```

## Deployment Server Info
- IP: 192.168.2.174
- SSH: Port 22
- User: user/user
- OS: Ubuntu 24.04.2 LTS
- Docker: 28.2.2
- GPU: NVIDIA RTX 5070 12GB VRAM

## Important Notes
- Always use `docker compose` (with space) not `docker-compose`
- The named volume `node_modules` prevents conflicts between host and container
- Port 3000 is exposed on the host, mapping to Vite's default 5173