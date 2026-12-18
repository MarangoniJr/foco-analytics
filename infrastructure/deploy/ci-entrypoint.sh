#!/usr/bin/env bash

set -Eeuo pipefail

COMMAND="${SSH_ORIGINAL_COMMAND:-}"

if [[ "$COMMAND" == "check" ]]; then
    echo "FOCO Analytics CI/CD: SSH autorizado"
    exit 0
fi

read -r ACTION SHA EXTRA <<< "$COMMAND"

if [[ -z "${EXTRA:-}" &&
      "$SHA" =~ ^[0-9a-f]{40}$ &&
      "$COMMAND" == "$ACTION $SHA" ]]; then

    case "$ACTION" in
        deploy)
            exec sudo -n \
              /opt/foco-analytics-deploy/deploy.sh \
              "$SHA" normal
            ;;

        deploy-migrations)
            exec sudo -n \
              /opt/foco-analytics-deploy/deploy.sh \
              "$SHA" migrate
            ;;
    esac
fi

echo "Comando nao autorizado" >&2
exit 1
