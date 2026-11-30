#!/bin/sh
# Blogginnholdet leses fra disk ved runtime (se src/lib/server/blog.ts), ikke
# ved bygg. Det gjør at admin-editoren kan skrive innlegg, men det betyr også
# at mappen maa finnes i containeren.
#
# Ved oppstart seedes innholdsmappen fra /app/content-seed (imaget). Filer som
# allerede finnes blir IKKE overskrevet, slik at det redaktoeren har skrevet
# eller endret ligger i fred. Nye innlegg fra git dukker opp ved neste deploy.
set -e

SEED=/app/content-seed
LIVE="${BLOG_DIR:-/app/src/content/blogg}"

if [ -d "$SEED" ]; then
  mkdir -p "$LIVE" 2>/dev/null || true
  find "$SEED" -type f -name '*.md' | while IFS= read -r f; do
    rel="${f#"$SEED"/}"
    dest="$LIVE/$rel"
    if [ ! -f "$dest" ]; then
      mkdir -p "$(dirname "$dest")" 2>/dev/null || true
      if cp "$f" "$dest" 2>/dev/null; then
        echo "blogg: la til $rel"
      else
        echo "blogg: ADVARSEL kunne ikke skrive $dest" >&2
      fi
    fi
  done
fi

exec "$@"
