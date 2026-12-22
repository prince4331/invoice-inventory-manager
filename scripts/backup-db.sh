#!/bin/bash
set -euo pipefail

# Database Backup Script
# Usage: ./scripts/backup-db.sh

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Load environment variables from .env
if [ -f "$PROJECT_DIR/.env" ]; then
    set -a
    source "$PROJECT_DIR/.env"
    set +a
fi

# Configuration
BACKUP_DIR="$PROJECT_DIR/backups/db"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/invoice_db_$TIMESTAMP.sql.gz"
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR"

echo "Starting database backup..."

if [ -z "${DATABASE_URL:-}" ]; then
    echo "Error: DATABASE_URL not set"
    exit 1
fi

pg_dump "$DATABASE_URL" | gzip > "$BACKUP_FILE"
echo "Backup successful: $BACKUP_FILE"

# Clean old backups
find "$BACKUP_DIR" -type f -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete 2>/dev/null || true
echo "Database backup complete."
