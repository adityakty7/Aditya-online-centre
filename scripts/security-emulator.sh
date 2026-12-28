#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
jar="${FIRESTORE_JAR:-$HOME/.cache/firebase/emulators/cloud-firestore-emulator-v1.22.0.jar}"
echo "9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c  $jar" | sha256sum -c -
unset GOOGLE_APPLICATION_CREDENTIALS FIREBASE_CONFIG FIREBASE_SERVICE_ACCOUNT FIREBASE_SERVICE_ACCOUNT_B64 FIREBASE_SERVICE_ACCOUNT_JSON FIREBASE_PRIVATE_KEY
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 GCLOUD_PROJECT=demo-centre
log=$(mktemp)
java -jar "$jar" --host 127.0.0.1 --port 8787 --project_id demo-centre --rules firestore.rules >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true; rm -f "$log"' EXIT
for i in {1..60}; do
  if grep -q 'Dev App Server is now running' "$log"; then break; fi
  kill -0 "$pid" || { tail "$log"; exit 1; }
  sleep 1
done
grep -q 'Dev App Server is now running' "$log" || { tail "$log"; exit 1; }
node --import tsx scripts/isolation.test.mjs
npm test
