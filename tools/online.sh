#!/bin/sh
# sh tools/online.sh : builds the app and puts it online: the gh-pages branch holds just the built app, and GitHub Pages shows that
set -e; cd "$(dirname "$0")/.."; npm run build; touch dist/.nojekyll; from=$(git rev-parse --short HEAD); url=$(git remote get-url origin); name=$(git config user.name); mail=$(git config user.email)
cd dist; rm -rf .git; git init -q -b gh-pages; git -c user.name="$name" -c user.email="$mail" add -A; git -c user.name="$name" -c user.email="$mail" commit -qm "The app, built from $from"
git -c credential.helper= -c credential.helper='!gh auth git-credential' push -f "$url" gh-pages; rm -rf .git
