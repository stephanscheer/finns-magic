#!/usr/bin/env bash
# Finns Magic auf den Pi (ssh scoreboard): Tests, Build, dann dist/ nach ~/finns-magic/www.
# Der Webserver (Benutzerdienst finns-magic-web) liefert die Dateien sofort aus – kein Neustart nötig.
set -euo pipefail
cd "$(dirname "$0")/../.."
npm test
npm run build
rsync -az --delete dist/ stephan@scoreboard:finns-magic/www/
ssh stephan@scoreboard 'curl -s -o /dev/null -w "Pi liefert aus: %{http_code}\n" http://127.0.0.1:8095/'
