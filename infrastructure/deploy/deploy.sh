#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export GIT_TERMINAL_PROMPT=0

APP="/opt/foco-analytics"
CONTROL="/opt/foco-analytics-deploy"
BACKEND="foco-analytics-backend"
FRONTEND="foco-analytics-frontend"
HEALTH="https://analytics.focosaudeanimal.com.br/api/health"

SHA="${1:-}"
MODE="${2:-normal}"

die() {
    echo "ERRO: $*" >&2
    exit 1
}

[[ $# -eq 2 ]] || die "Argumentos invalidos."
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || die "Commit invalido."
[[ "$MODE" == "normal" || "$MODE" == "migrate" ]] || die "Modo invalido."

exec 9>"$CONTROL/deploy.lock"
flock -n 9 || die "Ja existe um deploy em andamento."

cd "$APP"

[[ "$(git branch --show-current)" == "master" ]] \
    || die "Branch local diferente de master."

[[ -z "$(git status --porcelain)" ]] \
    || die "Existem alteracoes locais pendentes."

echo "Consultando GitHub..."

git fetch --no-tags origin \
  refs/heads/master:refs/remotes/origin/master

TARGET="$(git rev-parse origin/master)"

[[ "$SHA" == "$TARGET" ]] \
    || die "Commit nao corresponde ao master atual."

OLD_COMMIT="$(git rev-parse HEAD)"

git merge-base --is-ancestor "$OLD_COMMIT" "$TARGET" \
    || die "Atualizacao nao pode ser realizada por fast-forward."

cmp -s docker-compose.yml "$CONTROL/docker-compose.approved.yml" \
    || die "Docker Compose local precisa de revisao administrativa."

git show "$TARGET:docker-compose.yml" \
    | cmp -s - "$CONTROL/docker-compose.approved.yml" \
    || die "Alteracoes no Docker Compose exigem revisao administrativa."

git show "$TARGET:infrastructure/backup/backup-postgres.sh" \
    | cmp -s - "$CONTROL/backup-postgres.approved.sh" \
    || die "Mudancas no backup exigem revisao administrativa."

OLD_BACKEND="$(docker inspect --format '{{.Image}}' "$BACKEND")"
OLD_FRONTEND="$(docker inspect --format '{{.Image}}' "$FRONTEND")"

docker tag "$OLD_BACKEND" "$BACKEND:rollback"
docker tag "$OLD_FRONTEND" "$FRONTEND:rollback"

BUILD_DIR="$(mktemp -d "$CONTROL/build.XXXXXX")"

SWITCHED=0
TAGGED=0
MIGRATION_STARTED=0

cleanup() {
    RC=$?
    trap - EXIT
    set +e

    rm -rf -- "$BUILD_DIR"

    if [[ "$RC" -eq 0 ]]; then
        exit 0
    fi

    echo "Deploy apresentou falha."

    if [[ "$MIGRATION_STARTED" -eq 1 ]]; then
        docker compose stop frontend backend

        echo "Uma migracao foi iniciada."
        echo "Rollback automatico do banco nao sera executado."
        echo "Necessaria revisao administrativa antes de retomar."
    else
        if [[ "$TAGGED" -eq 1 ]]; then
            docker tag "$BACKEND:rollback" "$BACKEND:1.0"
            docker tag "$FRONTEND:rollback" "$FRONTEND:1.0"
        fi

        if [[ "$SWITCHED" -eq 1 ]]; then
            echo "Restaurando imagens anteriores..."

            docker compose up -d --no-deps --no-build \
              --force-recreate --wait --wait-timeout 120 backend

            docker compose up -d --no-deps --no-build \
              --force-recreate frontend

            curl --fail --silent --show-error \
              --retry 15 --retry-all-errors --retry-delay 2 \
              --max-time 10 "$HEALTH" \
              || echo "ATENCAO: rollback precisa de verificacao."
        fi
    fi

    exit "$RC"
}

trap cleanup EXIT

echo "Extraindo codigo versionado, sem arquivos .env..."

git archive "$TARGET" backend frontend \
    | tar -x -C "$BUILD_DIR"

echo "Construindo backend..."

docker build \
    -t "$BACKEND:candidate" \
    "$BUILD_DIR/backend"

echo "Construindo frontend..."

docker build \
    --build-arg VITE_API_URL=/api \
    -t "$FRONTEND:candidate" \
    "$BUILD_DIR/frontend"

TAGGED=1

docker tag "$BACKEND:candidate" "$BACKEND:1.0"
docker tag "$FRONTEND:candidate" "$FRONTEND:1.0"

echo "Verificando migracoes..."

CURRENT="$(docker compose run --rm --no-deps -T backend \
    alembic current | awk 'NF {print $1}')"

HEAD="$(docker compose run --rm --no-deps -T backend \
    alembic heads | awk 'NF {print $1}')"

[[ -n "$CURRENT" && -n "$HEAD" ]] \
    || die "Nao foi possivel validar a revisao do banco."

[[ "$HEAD" != *$'\n'* && "$CURRENT" != *$'\n'* ]] \
    || die "Multiplas revisoes Alembic exigem revisao."

if [[ "$CURRENT" != "$HEAD" ]]; then
    [[ "$MODE" == "migrate" ]] \
        || die "Nova migracao detectada. Execute o workflow manual com autorizacao."

    echo "Interrompendo somente o FOCO Analytics..."
    SWITCHED=1
    docker compose stop frontend backend

    echo "Criando backup preventivo..."
    systemctl start foco-analytics-backup.service

    MIGRATION_STARTED=1

    echo "Aplicando migracoes..."
    docker compose run --rm --no-deps -T backend \
      alembic upgrade head
else
    echo "Banco de dados ja atualizado."
fi

SWITCHED=1

echo "Atualizando backend..."

docker compose up -d \
    --no-deps \
    --no-build \
    --force-recreate \
    --wait \
    --wait-timeout 120 \
    backend

echo "Atualizando frontend..."

docker compose up -d \
    --no-deps \
    --no-build \
    --force-recreate \
    frontend

echo "Validando API local..."

LOCAL="$(curl --fail --silent --show-error \
    --retry 15 --retry-all-errors --retry-delay 2 \
    --max-time 10 http://127.0.0.1:8080/api/health)"

[[ "$LOCAL" == '{"status":"ok"}' ]] \
    || die "Health check local inesperado."

echo "Validando API HTTPS..."

PUBLIC="$(curl --fail --silent --show-error \
    --retry 15 --retry-all-errors --retry-delay 2 \
    --max-time 10 "$HEALTH")"

[[ "$PUBLIC" == '{"status":"ok"}' ]] \
    || die "Health check HTTPS inesperado."

git merge --ff-only "$TARGET"

printf '%s\n' "$TARGET" > "$CONTROL/last-successful-commit"

echo "DEPLOY CONCLUIDO COM SUCESSO."
echo "Commit: $TARGET"

docker compose ps
