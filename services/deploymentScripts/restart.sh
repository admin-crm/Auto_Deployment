#!/bin/bash

PROJECT_NAME=$1

if [ -z "$PROJECT_NAME" ]; then
  echo "Usage: $0 <project-name>"
  exit 1
fi

PROJECT_DIR="/var/www/html/$PROJECT_NAME"

if [ ! -d "$PROJECT_DIR" ]; then
  echo "Error: Project directory not found: $PROJECT_DIR"
  exit 1
fi

if command -v pm2 &> /dev/null; then
  pm2 restart "$PROJECT_NAME" 2>/dev/null || echo "PM2 process not found"
elif command -v docker &> /dev/null; then
  cd "$PROJECT_DIR"
  if [ -f "docker-compose.yml" ]; then
    docker-compose restart
  fi
elif command -v systemctl &> /dev/null; then
  sudo systemctl restart "$PROJECT_NAME"
else
  echo "No restart mechanism found"
  exit 1
fi