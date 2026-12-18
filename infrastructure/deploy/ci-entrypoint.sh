#!/bin/bash

set -Eeuo pipefail

case "${SSH_ORIGINAL_COMMAND:-}" in
    check)
        echo "FOCO Analytics CI/CD: SSH autorizado"
        ;;
    *)
        echo "Comando nao autorizado" >&2
        exit 1
        ;;
esac
