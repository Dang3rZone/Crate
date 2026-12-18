# Community payloads

One file per payload. The file name is the payload's id, like `my-payload.json`:

```json
{
  "repo": "owner/repo",
  "file": "my-payload.elf",
  "name": "My Payload",
  "category": "Utilities & Tools",
  "description": "What it does, in one line."
}
```

* `file` is the payload in the repo's releases. If its name changes with each version, put a `*` where it changes, like `my-payload_v*.elf`. It has to match one file.
* The version, download, date and checksum come from the latest full release on every run, so you never update this file for a new version.
* The repo has to be at least 30 days old.

A check on your pull request marks anything that's missing, and Dang3rZone reads every entry before it's merged. If you'd rather not open a pull request, [fill in the form](https://github.com/Dang3rZone/Crate/issues/new?template=payload.yml).
