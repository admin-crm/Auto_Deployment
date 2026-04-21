#!/bin/bash

PROJECT_NAME=$1
BRANCH=$2

if [ -z "$PROJECT_NAME" ] || [ -z "$BRANCH" ]; then
  echo "Usage: $0 <project-name> <branch>"
  exit 1
fi

BASE_DIR="${PROJECTS_BASE_DIR:-/var/www/html}"
PROJECT_DIR="$BASE_DIR/$PROJECT_NAME"

if [ ! -d "$PROJECT_DIR" ]; then
  echo "Error: Project directory not found: $PROJECT_DIR"
  exit 1
fi

cd "$PROJECT_DIR"
git checkout "$BRANCH"