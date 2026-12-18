#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

BACKUP_DIR="/opt/backups/foco-analytics"
CONTAINER="datahub-postgres"
DATABASE="foco_analytics"
DB_USER="datahub_admin"

TIMESTAMP=$(date -u +'%Y-%m-%d_%H-%M-%S')
BACKUP_FILE="${BACKUP_DIR}/${DATABASE}_${TIMESTAMP}.dump"
TEMP_FILE="${BACKUP_FILE}.tmp"

mkdir -p "$BACKUP_DIR"

trap 'rm -f "$TEMP_FILE"' EXIT

echo "Iniciando backup: $(date -Is)"

docker exec "$CONTAINER" \
  pg_dump \
  -U "$DB_USER" \
  -d "$DATABASE" \
  --format=custom \
  --compress=6 \
  > "$TEMP_FILE"

test -s "$TEMP_FILE"

docker exec -i "$CONTAINER" \
  pg_restore --list \
  < "$TEMP_FILE" > /dev/null

mv "$TEMP_FILE" "$BACKUP_FILE"

echo "Backup criado com sucesso:"
ls -lh "$BACKUP_FILE"

echo "Removendo backups com mais de 30 dias..."

find "$BACKUP_DIR" \
  -maxdepth 1 \
  -type f \
  -name 'foco_analytics_*.dump' \
  -mmin +43200 \
  -delete

echo "Backup finalizado: $(date -Is)"
