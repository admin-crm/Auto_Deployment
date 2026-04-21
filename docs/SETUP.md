# DeployMaster - Setup Instructions

## Prerequisites

- Ubuntu 20.04+ server
- Node.js 18+
- Git
- SSH access

## 1. Clone and Install

```bash
# Clone the project
cd /var/www

# Install backend dependencies
cd cbeezai_engine/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

## 2. Configure Environment

```bash
# Copy and edit environment file
cd ../backend
cp .env.example .env

# Edit .env with your settings
nano .env
```

Key configurations:
- `PROJECTS_BASE_DIR`: Directory containing your projects (default: `/var/www/html`)
- `JWT_SECRET`: Change the JWT secret key
- `DEFAULT_ADMIN_PASSWORD`: Change default admin password

## 3. Create Projects Directory

```bash
# Create the projects directory
sudo mkdir -p /var/www/html
sudo chown -R $USER:$USER /var/www/html

# Clone your projects into this directory
cd /var/www/html
git clone your-repo-url project-name
```

## 4. Start the Backend

```bash
cd cbeezai_engine/backend

# Development
npm run dev

# Production with PM2
pm2 start ../../pm2.config.js
pm2 save
```

## 5. Build and Start Frontend

```bash
cd cbeezai_engine/frontend

# Build for production
npm run build

# Start production server
npm start
```

## 6. Access the Application

- Frontend: `http://your-server-ip:3000`
- Backend API: `http://your-server-ip:3001`

Default login:
- Username: `admin`
- Password: `admin123`

## 7. Optional: Systemd Service

Create `/etc/systemd/system/deploymaster.service`:

```ini
[Unit]
Description=DeployMaster Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/cbeezai_engine/backend
ExecStart=/usr/bin/node src/index.js
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable deploymaster
sudo systemctl start deploymaster
```

## 8. Security Recommendations

1. Change default admin password
2. Use strong JWT secrets
3. Configure firewall (ufw):
   ```bash
   sudo ufw allow 3000/tcp
   sudo ufw allow 3001/tcp
   ```
4. Enable SSL with nginx reverse proxy
5. Run as non-root user

## Troubleshooting

Check logs:
```bash
pm2 logs deploymaster-backend
# or
journalctl -u deploymaster -f
```