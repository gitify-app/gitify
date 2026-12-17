# Configure Gitify with a JSON file

Open **Settings → Configuration file** to find the active file, open it in your default JSON editor or show it in its folder. Gitify watches the file while running. **Reload** reads it immediately. Changing the Linux X11 backend takes effect after a restart.

On the first launch after upgrading, Gitify imports previous preferences and filters if the default file is missing. An existing file takes precedence. The smallest valid file is `{}`. Omit a key to follow its default, including the system language. Explicit values stay pinned even if defaults change.

```json
{
  "settings": {
    "theme": "DARK",
    "playSound": false,
    "groupBy": "REPOSITORY"
  },
  "filters": {
    "includeSearchTokens": ["org:gitify-app"],
    "reasons": ["review_requested", "mention"]
  }
}
```

Gitify adds an optional `$schema` URL to new files so editors can suggest keys. Installed builds point to the `config.schema.json` asset on the matching GitHub release. Development builds use the schema on `main`. After an upgrade, Gitify refreshes its own URL the next time it saves a change. It preserves custom URLs and leaves `$schema` absent if you omit it.

Gitify validates offline using the bundled [schema](src/shared/config.schema.json). Use UTF-8 JSON up to 1 MiB. Gitify ignores unknown keys when it reads the file and removes them the next time it saves a change. Opening or reloading the file leaves it untouched. Invalid values for supported keys still block writes.

If `$schema` points to a newer Gitify release, Gitify opens the file read-only. Upgrade Gitify before editing it. Without a release tag, Gitify cannot detect a newer file. This includes files with a custom URL, a `main` URL or no `$schema`.

## Find and validate the file from a script or agent

Run the Gitify executable directly. The commands below use the standard macOS installation. On Linux or Windows, substitute the path to your Gitify binary. From a built source checkout, use `pnpm exec electron .` before each flag.

```sh
gitify=/Applications/Gitify.app/Contents/MacOS/Gitify
"$gitify" --config-path
"$gitify" --config-schema
"$gitify" --config-check
```

These commands work while the app is running and leave the file untouched. The first prints the absolute path and the second prints the installed JSON Schema. The check prints a JSON object with `path`, `valid`, `readOnly`, `error` and an optional `detail`. It exits with 0 for a valid file, including a read-only file, and 1 for a missing, unreadable or invalid file.

`--config-check` checks the original file and rejects unknown keys so you can catch typos before saving. For unknown keys, `detail` identifies the section without printing the key or its value. Compare that section with `--config-schema` to find the unsupported keys.

1. Run `--config-path` and `--config-check` with the same environment as the app. If `readOnly` is true, check the release tag and file permissions before editing. For a managed file, edit the source used by your dotfile manager.
2. Change only the requested keys. Preserve any schema reference and unrelated preferences. To restore a default, delete that key. To clear a filter group, remove the key or use an empty array.
3. Save a candidate alongside the destination and validate it before replacing the original. For example, run `GITIFY_CONFIG_PATH="$candidate" "$gitify" --config-check`. Stop on failure. If the original changed in the meantime, reapply the edit to the latest file.
4. Replace the target atomically, preserving any symlink and private permissions. Run `"$gitify" --config-check` again and read back the edited keys. Avoid simultaneous writers.

## File locations and sharing

| Platform | Default path                                                                          |
| -------- | ------------------------------------------------------------------------------------- |
| macOS    | `~/.config/gitify/config.json`                                                        |
| Linux    | `$XDG_CONFIG_HOME/gitify/config.json`, falling back to `~/.config/gitify/config.json` |
| Windows  | `%APPDATA%\Gitify\config.json`                                                        |

Development builds append `-dev` to the Gitify directory name. Set `GITIFY_CONFIG_PATH` to an absolute file path to override the location. Restart Gitify with that environment to switch files. A new custom file starts with defaults and skips migration. The override only selects the configuration file. Accounts and local data are shared with the same installation.

Gitify keeps accounts, authentication tokens and account-specific filter selections on the device. Never put credentials into the file. Search filters may reveal private repository names, organizations, authors or title keywords. Review them before sharing a dotfile.

Gitify writes changes from the app to the same file and follows symlinks. For a configuration managed outside Gitify, make the target read-only. You can still select accounts locally. If a running app encounters an invalid or missing file, it keeps the last valid values and pauses writes until the file is repaired. At startup an invalid file stays untouched and Gitify uses defaults.

**Reset Settings** restores preferences in the Settings screen while keeping the language and filters. **Reset file** also clears the language and portable filters after confirmation. Neither signs you out. The tray's full application reset signs you out and clears a writable configuration file.
