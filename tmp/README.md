# Work activity mirror

Copies only the **dates** of your work commits into a private repo on your personal GitHub account, as empty commits. Your personal contribution graph then shows your real working activity.

What leaves the work repos: commit timestamps only.
What never leaves: code, commit messages, file names, repo and organisation names. Commit hashes are stored only as one-way SHA-256 fingerprints, so re-runs skip what was already mirrored.

Check your company's policy before using it.

## One-time setup

1. On your personal account (`DeveloperFromUkraine`), create an **empty private** repo, for example `work-activity`.
2. Clone it on the work laptop:
   ```bash
   git clone git@github.com:DeveloperFromUkraine/work-activity.git ~/work-activity
   cd ~/work-activity && git commit --allow-empty -m "init" && git push -u origin HEAD
   ```
3. Use an email that is verified on `DeveloperFromUkraine` (Settings → Emails). The GitHub noreply address works too: `ID+DeveloperFromUkraine@users.noreply.github.com`.
4. On `DeveloperFromUkraine`: Settings → Public profile → turn on **Include private contributions on my profile**.

## Run

Preview first (nothing is written):

```bash
node mirror.mjs \
  --source ~/projects/work \
  --author your.name@company.com \
  --target ~/work-activity \
  --name "Volodymyr Kozlov" \
  --email your-personal@email.com \
  --dry-run
```

Then the same command with `--push` instead of `--dry-run`.

Options:

| Option | Meaning |
|---|---|
| `--source` | Folder(s) with your work repos, comma-separated. Repos up to 3 levels deep are found. |
| `--author` | Your work commit email(s) or name, comma-separated. Check with `git log -1 --format=%ae`. |
| `--target` | Local clone of the private personal repo. |
| `--name`, `--email` | Identity for the mirrored commits. The email must belong to your personal account. |
| `--since` | Start date, default one year back. |
| `--push` | Push after committing. |
| `--dry-run` | Only show what would be mirrored. |

Only commits that are in your local clones are seen, so run `git fetch --all` in the work repos first if you commit from several machines.

## Keep it updated

Run it on a schedule, for example every evening on macOS or Linux (`crontab -e`):

```
0 19 * * 1-5 cd ~/work-activity-mirror && /usr/local/bin/node mirror.mjs --source ~/projects/work --author your.name@company.com --target ~/work-activity --name "Volodymyr Kozlov" --email your-personal@email.com --push >> ~/work-activity-mirror/log.txt 2>&1
```

## Notes

- GitHub counts commits on the **default branch** of the repo. The script commits to whatever branch is checked out in `--target`, so keep it on `main`.
- The graph shows the date in your profile's time zone, so a commit made late at night may land on the next day.
- To undo everything, delete the `work-activity` repo.
