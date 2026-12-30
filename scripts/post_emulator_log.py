import json, os, re, sys, urllib.request
code = sys.argv[1]
raw = open("emulator_out.txt", "r", encoding="utf-8", errors="replace").read()
clean = re.sub(r"\x1b\[[0-9;]*m", "", raw)
body = f"### Real Firestore Emulator Output (exit {code}, {len(clean)} chars)\n\n```text\n{clean[-14000:]}\n```"
req = urllib.request.Request(
    f"https://api.github.com/repos/{os.environ['GH_REPO']}/commits/{os.environ['GH_SHA']}/comments",
    data=json.dumps({"body": body}).encode("utf-8"),
    headers={
        "Authorization": f"Bearer {os.environ['GH_TOKEN']}",
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "gh-actions-rules-ci",
    },
    method="POST",
)
with urllib.request.urlopen(req, timeout=20) as resp:
    print("COMMENT_POSTED:", resp.status)
