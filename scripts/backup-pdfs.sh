#!/bin/bash
set -euo pipefail

# PDF Storage Backup Script
# Usage: ./scripts/backup-pdfs.sh

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Load environment variables from .env
if [ -f "$PROJECT_DIR/.env" ]; then
    set -a
    source "$PROJECT_DIR/.env"
    set +a
fi

# Configuration
PDF_DIR="${PDF_STORAGE_DIR:-$PROJECT_DIR/data/pdfs}"
BACKUP_DIR="$PROJECT_DIR/backups/pdfs"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/invoice_pdfs_$TIMESTAMP.tar.gz"
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR"

if [ ! -d "$PDF_DIR" ]; then
    echo "Error: PDF directory $PDF_DIR does not exist"
    exit 1
fi

echo "Starting PDF storage backup..."

tar -czf "$BACKUP_FILE" -C "$PDF_DIR" .
echo "Backup successful: $BACKUP_FILE"

# Clean old backups
find "$BACKUP_DIR" -type f -name "*.tar.gz" -mtime +$RETENTION_DAYS -delete 2>/dev/null || true
echo "PDF backup complete."
