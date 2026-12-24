# Lasikar Status

The page `https://status.lasikar.com`. It runs on GitHub, not on our server, so it works when the server does not.

**This repo is public. Never put a key, a password or customer data here.**

| File | What it does |
|---|---|
| `index.html`, `style.css`, `status.js` | the page |
| `message.txt` | a message for customers. Empty = no message |
| `check.py` | asks the four addresses, three times before it calls one down |
| `save.sh` | saves the result in the branch `data`, and once a month a copy in `history/` |
| `.github/workflows/check.yml` | runs both every 5 minutes (GitHub is sometimes some minutes late) |
| `CNAME` | the address of the page. Do not delete |

## Telling customers something
On GitHub open `message.txt`, press the pencil, write the text, **Commit changes**. It shows after a minute or two (at most ten).
To take it away, empty the file the same way. Example:

> Planned maintenance tonight, 23:00 to 23:30 (Pakistan time). Fit and Move will not open during this time.

## Adding or changing an address
In `check.py` (`SITES`) and in `status.js` (`SITES`), with the same short name.

## If it stops checking
Actions > Check: press **Enable workflow** if GitHub switched it off, then **Run workflow**.

The font is Outfit (SIL Open Font License, `fonts/OFL.txt`).
