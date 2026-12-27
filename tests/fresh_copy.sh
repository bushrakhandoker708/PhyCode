#!/bin/bash
# Makes a clean copy of one commit for the browser suite, and stops if any part of it fails.
# Usage: bash tests/fresh_copy.sh <commit> <empty-or-old copy folder>
set -eu
commit=$(git rev-parse --short "$1")
copy=$2
[ -d "$copy" ] || mkdir -p "$copy"
cd "$copy"
rm -rf src public tests .next-test .next-test-bare TESTED_COMMIT
cd - >/dev/null
git archive "$commit" | tar --exclude='docs/*' -x -C "$copy"
for f in src/pages/index.tsx tests/app.py package.json; do
  git show "$commit:$f" | tr -d "\r" | cmp -s - <(tr -d "\r" < "$copy/$f") || { echo "copy differs from $commit in $f" >&2; exit 1; }
done
echo "$commit" > "$copy/TESTED_COMMIT"
echo "clean copy of $commit in $copy"
