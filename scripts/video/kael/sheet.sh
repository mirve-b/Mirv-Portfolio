#!/bin/bash
# sheet.sh film.html out.png t1 t2 ...   → a contact sheet of stills (3 across) for checking framing
cd "$(dirname "$0")"; F="$(cd ../../.. && pwd)/node_modules/ffmpeg-static/ffmpeg"
page="$PWD/$1"; out="$2"; shift 2; ts=$(IFS=,; echo "$*"); tmp=$(mktemp -d)
node ../render-html.mjs "$F" "$page" "$tmp/s" 1 "$ts" >/dev/null || exit 1
args=(); n=0; for t in "$@"; do args+=(-i "$tmp/s-$t.jpg"); n=$((n+1)); done
lay=""; for ((i=0;i<n;i++)); do lay+="$(( (i%3)*1440 ))_$(( (i/3)*900 ))|"; done
"$F" -v error -y "${args[@]}" -filter_complex "xstack=inputs=$n:layout=${lay%|}:fill=black,scale=$((1440*3/2)):-1" "$out"; rm -rf "$tmp"
