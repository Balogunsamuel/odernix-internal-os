#!/bin/bash
# Daily PostgreSQL backup script for VPS deployment
# Run via cron: 0 2 * * * /path/to/docker/backup.sh >> /var/log/odernix-backup.log 2>&1

set -e

BACKUP_DIR="/var/backups/odernix"
DATE=$(date +%Y%m%d_%H%M%S)
DB_CONTAINER="${DB_CONTAINER:-odernix-postgres}"
DB_NAME="${DB_NAME:-odernix_os}"
DB_USER="${DB_USER:-odernix}"

# Ensure backup directory exists
mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting backup..."

# Create backup from Docker container
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_DIR/daily_$DATE.sql.gz"

echo "[$(date)] Daily backup created: daily_$DATE.sql.gz"

# Keep last 30 daily backups
find "$BACKUP_DIR" -name "daily_*.sql.gz" -mtime +30 -delete
echo "[$(date)] Old daily backups cleaned up"

# Weekly backup (Sundays)
if [ "$(date +%u)" -eq 7 ]; then
  cp "$BACKUP_DIR/daily_$DATE.sql.gz" "$BACKUP_DIR/weekly_$DATE.sql.gz"
  find "$BACKUP_DIR" -name "weekly_*.sql.gz" -mtime +90 -delete
  echo "[$(date)] Weekly backup created"
fi

# Monthly backup (1st of month)
if [ "$(date +%d)" -eq 01 ]; then
  cp "$BACKUP_DIR/daily_$DATE.sql.gz" "$BACKUP_DIR/monthly_$DATE.sql.gz"
  # Keep monthly backups for 5 years (1825 days)
  find "$BACKUP_DIR" -name "monthly_*.sql.gz" -mtime +1825 -delete
  echo "[$(date)] Monthly backup created"
fi

# Yearly backup (January 1st)
if [ "$(date +%m%d)" -eq 0101 ]; then
  cp "$BACKUP_DIR/daily_$DATE.sql.gz" "$BACKUP_DIR/yearly_$(date +%Y).sql.gz"
  # Keep yearly backups indefinitely (for 20+ year retention)
  echo "[$(date)] Yearly backup created"
fi

echo "[$(date)] Backup completed successfully"
