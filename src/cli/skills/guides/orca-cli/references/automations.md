# Automations

An automation is a scheduled Orca prompt run by a chosen provider against either a repo-created worktree or an existing workspace.

```text
ORCA automations list --json
ORCA automations show <automationId> --json
ORCA automations create --name "Daily review" --trigger daily --time 09:00 --prompt "Review open changes" --provider codex --repo id:<repoId> --json
ORCA automations create --name "Weekday triage" --trigger "0 9 * * 1-5" --prompt "Triage issues" --provider claude --repo path:/abs/repo --disabled --json
ORCA automations create --name "Inbox digest" --trigger hourly --prompt "Summarize unread mail" --provider codex --workspace active --reuse-session --json
ORCA automations edit <automationId> --trigger weekdays --time 09:30 --fresh-session --json
ORCA automations run <automationId> --json
ORCA automations runs --id <automationId> --json
ORCA automations cancel-run <automationId> --run <runId> --json   # a run still shown as running; its agent keeps going
ORCA automations remove <automationId> --json   # or: automations delete
```

Schedules accept `hourly`, `daily`, `weekdays`, `weekly`, 5-field cron, or an RRULE built from FREQ=HOURLY|DAILY|WEEKLY, BYDAY (weekly only), BYHOUR (daily/weekly) and BYMINUTE. Use `--time <HH:MM>` with `daily`/`weekdays`/`weekly`, and `--day <0-6>` only with `weekly` where Sunday is `0`.

Use `--precheck <command>` to run a shell command only before scheduled runs. Exit code `0` continues; any other exit, error, or timeout skips the run. Set the time limit with `--precheck-timeout <seconds>` (default `60`). Skips appear in Orca run history and `ORCA automations runs --id <automationId> --json` with status `skipped_precheck`.

On `ORCA automations edit`, `--precheck <command>` keeps the saved timeout unless you also pass `--precheck-timeout`, and `--precheck-timeout <seconds>` alone retimes the saved command.

**Run now** in Orca and `ORCA automations run <automationId>` intentionally bypass the precheck, so you can test the automation or override its scheduled condition.

Use `--repo <selector>` for a new worktree per run, or `--workspace <selector>` / `--workspace-mode existing` for an existing Orca worktree. `--repo` and `--workspace` are mutually exclusive. Use `--reuse-session` only for existing-workspace automations; if the previous terminal is gone, Orca falls back to a fresh session. Prefer `--disabled` while testing setup.

Use `--setup run|skip` on create or edit to choose whether each new-per-run worktree runs the repository's setup script; an explicit choice overrides the repository setup policy. Omitted on create, no choice is saved (current Orca skips setup); omitted on edit, the saved choice is kept. `--setup` is refused for existing-workspace automations, including a create with no target run from inside an Orca worktree (pass `--workspace-mode new-per-run` or omit `--setup`), and on hosts whose Orca is too old to keep it. Text output shows the saved choice as `setup: run`, `setup: skip`, or `setup: not set`.

On a plain folder project, `new_per_run` creates separate Orca workspace entries pointing to the same folder. Removing the automation leaves these entries available. To remove one, copy its full `id` from `ORCA worktree list --json`, then run `ORCA worktree rm --worktree "id:<full-instance-id>"`. This removes that entry and stops its sessions without deleting the folder or touching Git. Select by instance ID rather than the shared path; the folder project root cannot be removed with this command.

Use `--extra-agent-args="--model opus --effort high --add-dir docs"` to add arguments after the host's default agent Arguments on every fresh run (always pass it with `=`, since the value starts with `--`). Only model and effort options, plus Claude's `--add-dir`, are accepted, for `antigravity`, `claude`, `codex`, `codebuddy`, `cursor`, `grok`, `omp`, and `pi` (`--model`, `--thinking`). Model or effort in the extras replaces the default's; a default Pi `--provider` stays and scopes the model. Extras can't be combined with `--reuse-session`. `--extra-agent-args=` on edit clears them.

## Bot automations

A bot's automation names the bot instead of a provider and place, and runs on a schedule, or once at a time (a reminder):

```text
ORCA automations create --bot <name> --name "Daily digest" --trigger daily --time 09:00 --prompt "Summarize what changed" --json
ORCA automations create --bot <name> --name "Stretch break" --once --by <ISO time with offset> --prompt "Remind me to stretch" --json
```

`--runs-in new` (the default) starts a new conversation in the bot's home for each run, except that one made from a chat other than its Home Chat runs in that chat (the bot's Chat once that chat is closed), so its results reach whoever asked there; `chat` continues the bot's Chat, and `chat:<id>` (an id `orca bot chats` prints) continues that chat instead; a run whose chat was closed fails rather than going elsewhere. A wait (`--once`) with no `--runs-in`, or `--runs-in chat`, runs in the chat that made it, or in the bot's Chat when made elsewhere or when that chat is closed by the time it fires. `--results-to chat` (the default) sends the result to the chat the run is in; `none` adds no copy. `automations create` and `show` print where results go as `results to:` (`--json` output leaves it out; run `automations show <id>` to see it). A reminder (`--by`) usually runs within about a minute of its time. `automations edit` changes either and keeps the automation's id and run history.

A bot's automation runs on the bot's agent and model unless it names its own: `--agent <agent> [--model <id>] [--effort <level>]` with `--runs-in new` (a chat keeps that chat's agent). It still runs as the bot, with its folder, memory and results, so use it instead of a project automation when one job needs another agent or model. On `automations edit`, `--model` or `--effort` alone keeps the automation's agent, another `--agent` starts that agent on its own defaults, and `--agent bot` goes back to the bot's.
