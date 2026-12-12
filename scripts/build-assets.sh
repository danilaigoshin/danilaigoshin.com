#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
CHROME=${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
TMP_DIR="$ROOT/tmp/art-build"
PDF_OUTPUT_DIR="$ROOT/output/pdf"

if [ ! -x "$CHROME" ]; then
  echo "Google Chrome was not found at: $CHROME" >&2
  exit 1
fi

mkdir -p "$TMP_DIR" "$PDF_OUTPUT_DIR"
rm -rf "$TMP_DIR/chrome-profile-"*

CHROME_RUN=0

chrome_to_file() {
  OUTPUT_FILE=$1
  SCALE_FACTOR=$2
  shift 2
  CHROME_RUN=$((CHROME_RUN + 1))
  rm -f "$OUTPUT_FILE"
  "$CHROME" \
    --headless=new \
    --disable-gpu \
    --disable-background-networking \
    --disable-component-update \
    --disable-default-apps \
    --disable-extensions \
    --disable-sync \
    --no-default-browser-check \
    --no-first-run \
    --hide-scrollbars \
    --force-device-scale-factor="$SCALE_FACTOR" \
    --run-all-compositor-stages-before-draw \
    --virtual-time-budget=1500 \
    --user-data-dir="$TMP_DIR/chrome-profile-$CHROME_RUN" \
    "$@" >/dev/null 2>&1 &
  CHROME_PID=$!

  attempt=0
  while [ ! -s "$OUTPUT_FILE" ]; do
    if ! kill -0 "$CHROME_PID" 2>/dev/null; then
      wait "$CHROME_PID" || true
      break
    fi
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 300 ]; then
      break
    fi
    sleep 0.1
  done

  if [ ! -s "$OUTPUT_FILE" ]; then
    kill -KILL "$CHROME_PID" 2>/dev/null || true
    wait "$CHROME_PID" 2>/dev/null || true
    echo "Chrome did not create: $OUTPUT_FILE" >&2
    exit 1
  fi

  # Chrome creates the target before every pixel/byte has been flushed.
  sleep 1.5
  kill "$CHROME_PID" 2>/dev/null || true
  wait "$CHROME_PID" 2>/dev/null || true
}

if [ "${1:-}" != "--resumes-only" ] && [ "${1:-}" != "--social-only" ]; then
  chrome_to_file "$TMP_DIR/app-icon.png" 1 --window-size=720,720 --screenshot="$TMP_DIR/app-icon.png" "file://$ROOT/art/app-icon.html"
  sips -z 180 180 "$TMP_DIR/app-icon.png" --out "$ROOT/public/apple-touch-icon.png" >/dev/null
fi

if [ "${1:-}" = "--icon-only" ]; then
  rm -rf "$TMP_DIR"
  echo "Built app icon from public/favicon.svg."
  exit 0
fi

if [ "${1:-}" != "--social-only" ]; then
for EDITION in Product Full_Stack; do
  if [ "$EDITION" = "Product" ]; then
    RESUME_SOURCE="$ROOT/cv/index.html"
  else
    RESUME_SOURCE="$ROOT/cv/full-stack/index.html"
  fi
  RESUME_FILE="Danila_Igoshin_${EDITION}_Engineer_CV.pdf"
  chrome_to_file "$PDF_OUTPUT_DIR/$RESUME_FILE" 1 \
    --no-pdf-header-footer \
    --print-to-pdf-no-header \
    --print-to-pdf="$PDF_OUTPUT_DIR/$RESUME_FILE" \
    "file://$RESUME_SOURCE"
  cp "$PDF_OUTPUT_DIR/$RESUME_FILE" "$ROOT/$RESUME_FILE"
done

# Preserve old bookmarks and downloads with the current Product Engineer edition.
cp "$ROOT/Danila_Igoshin_Product_Engineer_CV.pdf" "$ROOT/Danila_Igoshin_Senior_Frontend_Engineer_CV.pdf"
fi

if [ "${1:-}" = "--resumes-only" ]; then
  rm -rf "$TMP_DIR"
  echo "Built Product Engineer and Full-stack Engineer resumes."
  exit 0
fi

chrome_to_file "$TMP_DIR/og-image@2x.png" 2 --window-size=1200,630 --screenshot="$TMP_DIR/og-image@2x.png" "file://$ROOT/art/og-image.html"
chrome_to_file "$TMP_DIR/og-cv@2x.png" 2 --window-size=1200,630 --screenshot="$TMP_DIR/og-cv@2x.png" "file://$ROOT/art/og-cv.html"
chrome_to_file "$TMP_DIR/og-cv-full-stack@2x.png" 2 --window-size=1200,630 --screenshot="$TMP_DIR/og-cv-full-stack@2x.png" "file://$ROOT/art/og-cv-full-stack.html"
chrome_to_file "$TMP_DIR/og-smartway@2x.png" 2 --window-size=1200,630 --screenshot="$TMP_DIR/og-smartway@2x.png" "file://$ROOT/art/og-smartway.html"
chrome_to_file "$TMP_DIR/linkedin-banner.png" 1 --window-size=3168,792 --screenshot="$TMP_DIR/linkedin-banner.png" "file://$ROOT/art/linkedin-banner.html"

for HEADER in x-banner x-banner-dark; do
  sips --resampleWidth 1500 "$ROOT/art/generated/product-engineer-2026-11-26/$HEADER.png" \
    --out "$TMP_DIR/$HEADER.png" >/dev/null
done

rm -f \
  "$ROOT/public/og-image.jpg" \
  "$ROOT/public/og-cv.jpg" \
  "$ROOT/public/linkedin-banner.jpg"

# Export the imagegen masters through the source boards at exact public sizes.
# PNG preserves the typography without adding JPEG compression artifacts.
cp "$TMP_DIR/og-image@2x.png" "$ROOT/public/og-image-v2.png"
cp "$TMP_DIR/og-cv@2x.png" "$ROOT/public/og-cv-v2.png"
cp "$TMP_DIR/og-cv-full-stack@2x.png" "$ROOT/public/og-cv-full-stack.png"
cp "$TMP_DIR/og-smartway@2x.png" "$ROOT/public/og-smartway.png"

# Old direct links should show the same portfolio and résumé cards.
cp "$TMP_DIR/og-image@2x.png" "$ROOT/public/og-image.png"
cp "$TMP_DIR/og-cv@2x.png" "$ROOT/public/og-cv.png"
cp "$TMP_DIR/linkedin-banner.png" "$TMP_DIR/x-banner.png" "$TMP_DIR/x-banner-dark.png" "$ROOT/public/"

rm -rf "$TMP_DIR"

if [ "${1:-}" = "--social-only" ]; then
  echo "Built social images."
else
  echo "Built both resume PDFs and social images."
fi
