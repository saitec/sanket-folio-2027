#!/usr/bin/env bash
# Puts dist/ on the gh-pages branch, as one new commit on top of the last. No force-push. Build first.
set -euo pipefail
[ -f dist/index.html ] || { echo "Build first: npm run build"; exit 1; }
touch dist/.nojekyll
export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
git --work-tree=dist add -Af .
tree=$(git write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
from="Site from $(git rev-parse --short HEAD)"
if git fetch -q origin gh-pages 2>/dev/null; then
  parent=$(git rev-parse FETCH_HEAD)
  [ "$(git rev-parse "$parent^{tree}")" != "$tree" ] || { echo "Already live, nothing to do"; exit 0; }
  commit=$(git commit-tree "$tree" -p "$parent" -m "$from")
else
  commit=$(git commit-tree "$tree" -m "$from")
fi
git push origin "$commit:refs/heads/gh-pages"
