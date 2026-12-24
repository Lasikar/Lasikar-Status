#!/bin/bash
# Gets the last status.json, runs the check, saves it again. Runs on GitHub (.github/workflows/check.yml),
# from the top folder of the repo: bash checker/save.sh
# The branch "data" holds only the newest status.json: each save replaces it, so the repo does not grow.
# On the first run of a month a copy goes to main (history/status.json). It is a backup, and it keeps the schedule
# alive: GitHub stops the schedule of a public repo after 60 days without a commit.
set -euo pipefail
export GIT_AUTHOR_NAME=status GIT_AUTHOR_EMAIL=status@users.noreply.github.com GIT_COMMITTER_NAME=status GIT_COMMITTER_EMAIL=status@users.noreply.github.com
found=0; git ls-remote --exit-code origin refs/heads/data >/dev/null || found=$?
if [ "$found" = 0 ]; then
    git fetch -q --depth 1 origin data
    git show FETCH_HEAD:status.json > /tmp/status.json
elif [ "$found" = 2 ]; then     # there is no such branch: the very first run, or somebody deleted it
    if [ -f history/status.json ]; then cp history/status.json /tmp/status.json; else rm -f /tmp/status.json; fi
else
    echo "GitHub did not answer. Nothing changed."; exit 1
fi
python3 checker/check.py /tmp/status.json
[ -f /tmp/status.json ] || exit 0

file=$(git hash-object -w /tmp/status.json)
tree=$(printf '100644 blob %s\tstatus.json\n' "$file" | git mktree)
git push -q -f origin "$(git commit-tree "$tree" -m "Last check")":refs/heads/data

month=$(date -u +%Y-%m)
if [ "$(cat history/month 2>/dev/null)" != "$month" ]; then
    mkdir -p history; cp /tmp/status.json history/status.json; echo "$month" > history/month
    git add history; git commit -q -m "Copy of the history, $month"; git push -q origin HEAD:main || echo "The copy waits for the next check."
fi
