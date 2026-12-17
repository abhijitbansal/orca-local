# Local-only architecture

This fork of `stablyai/orca` runs entirely on the local machine. This page is the
contract the tree is held to, the list of sockets that remain, and the places where
the fork still reaches the network. The enforcement lives in
`config/scripts/check-local-only.mjs` (run by `pnpm run check:local-only` and by
`pnpm lint`); the exemptions live in `config/local-only-allowlist.txt`. To keep the
fork current with upstream, follow [local-only-upstream-sync.md](./local-only-upstream-sync.md).

Design and plan: `docs/local-only/2026-10-01-local-only-spec-a-design.md` and
`docs/local-only/2026-10-01-local-only-spec-a-plan.md`, `docs/local-only/2026-10-02-local-only-spec-b-design.md` and its plan.

## Invariants

- **I1, egress.** No Orca code opens a connection to a non-loopback host, with eight exceptions:
  - the user's git CLI against their own remotes (including its own `GIT_SSH_COMMAND` handling, which is git's SSH, not Orca's)
  - the embedded browser pane
  - `shell.openExternal`, which hands off to the OS browser
  - user-initiated speech-model and scrcpy downloads
  - one zero byte sent to the LAN multicast address `224.0.0.251:5353` when the user requests the macOS Local Network permission, which is what makes macOS show the prompt (`src/main/ipc/developer-permissions/developer-permissions.ts`)
  - the "Install ipykernel" button of the notebook kernel setup dialog, which runs `python -m pip install -U ipykernel` (also into a new virtual environment) and so downloads from the Python package index (`src/main/notebook/python-environments.ts`). Nothing runs it unless the user presses the button.
  - the plugin catalog refresh: the Refresh button, adding a catalog, previewing an update and the `orca plugin` commands run git against the catalog sources the user added. Viewing a catalog, listing it or showing its images reads the cache only, and nothing refreshes a catalog on a timer. Hovering a plugin card fetches nothing.
  - the plugin page fetch: opening a plugin's own page (a click on its card) and pressing Install run a git checkout of that plugin's repository (`plugins:previewMarketplacePlugin`). That host is chosen by the catalog's author and may differ from the catalog source the user added.

  Agent CLIs that Orca spawns (claude, codex, ...) talk to their vendors themselves. That traffic is out of scope.

  **MCP servers.** Orca's own processes never connect to a hosted MCP server. The one place Orca's code dials an MCP server over HTTP is `orca mcp connect`: `mcpServerConnection` answers it with no connection for a hosted address, and the bridge refuses any non-loopback address itself (`requireLoopbackEndpoint`, redirects limited to the same origin). A hosted address Orca never connects to is still handed on: `SessionMcpTools.for` (`session-mcp-tools.ts`) and `terminalServers` (`terminal-mcp-servers.ts`) pass a hosted URL that has no saved headers or sign-in to the agent CLI unchanged, and the CLI connects itself, which is the out-of-scope traffic above. A server with saved headers is never launched, and a terminal agent that reads only its own file (grok, cursor, droid, antigravity) gets no entry for a hosted address. The catalog lists only apps that need no sign-in. The guard rejects any import of an MCP SDK client module (the HTTP, SSE and WebSocket transports, auth, middleware) outside the one allowlisted loopback file; only the client class and the stdio transport pass.

  **Spellcheck.** On Windows and Linux Chromium downloads spellcheck dictionaries from an outside host, so the main process turns the spellchecker off for the default session and every session created later and points their dictionary download URL at an unreachable loopback port (`src/main/startup/spellchecker-dictionary-policy.ts`). The main and companion windows are created with `spellcheck: false` there too, and the two spellcheck settings are hidden. macOS uses the system checker and downloads nothing.

  **Plugins.** A plugin is user-installed code. Its panels run in sessions that refuse every request, but a trusted-worker plugin runs in a Node process (`src/main/plugins/workers/parent-process/plugin-host-process.ts`) and Orca puts no network limit on it. Installing such a plugin is the user's decision, and what it connects to is outside this contract.

- **I2, ingress.** Nothing binds a non-loopback address. These listeners remain:
  - the CLI runtime Unix socket or Windows named pipe
  - the PTY daemon socket
  - loopback-only helpers: the agent-hook HTTP server, the bot and daemon tool relays, the plugin frame guest sessions, the browser CDP proxy, and the label proxy

  There is no `orca://` protocol handler, no cloud relay socket, and no inbound pairing.

- **I3, telemetry.** Events keep their schema validation and consent gate. The transport is a local JSONL file under `userData`. No code reads that file over a socket.

- **I4, no remote execution.** No code path can create an `ssh:` or `runtime:` execution host, open an SSH connection, deploy a relay or orcad to another machine, or dial a remote Orca runtime. `ExecutionHostKind`/`ExecutionHostId` keep their `ssh` and `runtime` members as inert values nothing can construct. A legacy value reaching a seam fails closed with a typed "unsupported in this build" error; it never falls back to local. Persisted rows that name such a host are dropped at profile load (`src/main/persistence/loading-store/remote-execution-host-strip.ts`).

## Remaining listeners

Re-derive with:

```bash
rg -n "\.listen\(|createServer\(|new WebSocketServer\(" src -g '!*.test.*'
```

Production listeners (test fixtures and harnesses are listed separately below). Sites are file paths without line numbers, which drift on every merge; the v1.4.311 merge added the tool-relay, plugin-frame, provider-process and desktop-owner rows:

| Listener                                   | Site                                                                     | Bind address                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| CLI runtime RPC                            | `src/main/runtime/rpc/transports/unix-socket-transport.ts`               | Unix socket `o-<pid>-*.sock` under `userData`, or a Windows named pipe. No TCP. |
| PTY daemon                                 | `src/main/daemon/server/daemon-server-lifecycle.ts`                      | Unix socket or named pipe at the endpoint's `bindPath()`. No TCP.               |
| Desktop owner watch                        | `src/main/backend/backend-desktop-owner-watch.ts`                        | Unix socket in a fresh 0700 directory (Linux only). No TCP.                     |
| Provider-process owner channels            | `src/main/provider-process/provider-owner-channels.ts`                   | Unix socket or named pipe at a generated path. No TCP.                          |
| Agent-hook HTTP server                     | `src/shared/agent-hook-listener/transport/agent-hook-startup.ts`         | `127.0.0.1`, preferred or ephemeral port.                                       |
| Bot tool relay                             | `src/main/bots/tool-relay/bot-tool-relay.ts`                             | `127.0.0.1`, ephemeral port.                                                    |
| Daemon tool-relay front                    | `src/main/daemon/tool-relay-front/daemon-tool-relay-front.ts`            | `127.0.0.1`, ephemeral port.                                                    |
| Plugin frame guest sessions                | `src/main/plugins/panels/guest-isolation/plugin-frame-guest-sessions.ts` | `127.0.0.1`, ephemeral port.                                                    |
| Browser CDP proxy (HTTP + WebSocket)       | `src/main/browser/cdp/transport/cdp-ws-proxy.ts`                         | `127.0.0.1`, ephemeral port.                                                    |
| Localhost worktree label proxy             | `src/main/ports/workspace-labels/localhost-worktree-label-proxy.ts`      | `127.0.0.1`, ephemeral port.                                                    |
| Agent-hook HTTP server inside a WSL distro | `src/wsl-guest/agent-hooks/server/agent-hook-server-bind.ts`             | `127.0.0.1` of the distro, reached over the WSL hook relay (same machine).      |

Test-only listeners (not shipped behavior, all `127.0.0.1`): the `*-electron-fixture.ts`
and probe files under `src/main/browser/element-grab/testing/` and
`src/main/browser/electron-fixtures/`, and the test fixtures beside the bot tool relay
and the CDP proxy. The only `new WebSocketServer(` construction in non-test source is
`src/main/browser/cdp/transport/cdp-ws-proxy.ts`, which attaches to the loopback
HTTP server above.

There is no runtime WebSocket listener. `ws-transport.ts` and
`runtime-rpc-network-exposure.ts` are gone, so `orca serve` accepts
connections only over the Unix socket or named pipe. The guard's `wildcard-bind`
rule fails on any `host`/`hostname`/`bindHost`/`address` of `0.0.0.0` or `::`, or a
`.listen(`/`.bind(` call with such a host argument. The tree-wide
`config/scripts/static-analysis/network-boundaries/websocket-server-loopback-bind.test.ts`
ratchet (with its scanner beside it) additionally fails any `new WebSocketServer({ port })`
that does not pass a `host`; upstream deleted it in v1.4.311 and the fork kept it. The two
guards cover different shapes: the ratchet reads option keys, the guard reads host
values. Constructions with `noServer: true` or an attached `server` have no port of their
own to bind.

## Remaining egress exceptions

Outside I1's eight exceptions, nothing in `src/` should name a cloud host. These
are the exceptions as they exist in the tree.

- **Git CLI.** `git fetch`, `push`, `clone` run the user's own git binary against
  the user's own remotes. Orca's provider API integrations (GitHub, GitLab,
  Bitbucket, Azure DevOps, Gitea, Jira, Linear) and the `gh`/`glab` runners are
  removed.
- **Embedded browser pane.** Unrestricted by design: it is a user-driven browser.
  It is a `<webview>`, which the app-window CSP does not govern. Favicons for
  pages in it are blocked by the app-window CSP (`img-src` excludes http/https);
  that cosmetic loss is deliberate.
- **`shell.openExternal`.** Help, docs, issue and share links hand off to the OS
  browser. Orca opens no connection.
- **Build-time pinned Node fetch.** Packaging scripts in `config/scripts/`
  (`pinned-node-downloads.mjs`) download the pinned, SHA-256-verified Node for the
  macOS terminal host and the Linux AppImage. The `nodejs.org` URLs live only
  there, never in `src/`; the shipped app never downloads Node.
- **Speech-model and scrcpy downloads.** User-initiated, HTTPS only
  (`src/main/speech/speech-model-http-download.ts`, `src/main/emulator/android/scrcpy-server-download.ts`).

The renderer's own CSP (`src/renderer/index.html` and `popout.html`) restricts
`connect-src` to `'self'`, `blob:`, and loopback HTTP/WS, and `img-src` to local
schemes. Monaco workers, pdf.js wasm, vscode-oniguruma, mermaid and xterm run
under it; `<webview>` is exempt.

### Allowlist entries (`config/local-only-allowlist.txt`)

Every entry carries a justification comment. The categories:

- **Help, docs and issue links** opened with `shell.openExternal`: the sidebar help menu, the link-routing dialog, the terminal error toast, the feature-wall tile and workflow data.
- **Share-usage card text** and the `x.com` intent opened in the OS browser.
- **Strings only**: CLI help examples, a code comment link, and a pasteable install command Orca never runs.
- **Identifier strings only**: the `https://api.openai.com/auth` JWT claim key read from a local Codex auth file (`codex-auth-identity.ts`), never a request URL.
- **Proxy resolution only**: `session.resolveProxy(url)` classifies a URL and never connects (`src/main/network/proxy-settings.ts`).
- **Port-scan address classification**, not a listener bind (`local-workspace-port-address.ts`).

### CI workflows

`.github/workflows/docs.yml` is left in place. Its release gate and
production deploy jobs are gated on `github.repository == 'stablyai/orca'`, so it
never deploys from this fork. The
downloads-badge workflow and its assets were removed because this fork ships no
downloads.

### Guard rules (`check-local-only.mjs`)

Scans non-test sources under `src/`, `package.json`, and every
`config/electron-builder*.config.cjs`:

- `forbidden-host`: a cloud hostname in a source line. The list is `FORBIDDEN_HOSTS` in the script: Orca's own cloud, telemetry, Git providers, issue trackers, chat and connector services, model vendors, package registries and favicon services.
- `network-call`: a file that can open a connection (`fetch(`, `net.connect`, `http.request`, a connecting import or wrapper). Hosts can be assembled at runtime, so every such file is vetted by hand and listed with a reason.
- `forbidden-import`: an import of `posthog-node`, `posthog-js`, `electron-updater`, `@octokit/*`, `@sentry/*`, `ssh2` (and `ssh2/*`, `ssh2-*`), `tweetnacl`. Type-only imports are exempt. Also covered: `@linear/sdk`, `@slack/*`, `@composio/*`, `@larksuiteoapi/*` and `googleapis`.
- `forbidden-dependency`: the same names in `package.json`.
- `builder-publish` / `builder-protocols`: an electron-builder `publish` (other than `null`) or `protocols` entry.
- `wildcard-bind`: see above.
- Allowlist rows are `path:rule` or `path:rule:match`; the three-segment form exempts one dependency name.

## Local telemetry

- **File:** `<userData>/logs/telemetry.ndjson` (`src/main/telemetry/client.ts`).
- **Format:** one JSON record per line, `type: "telemetry-event"`, written by `createLocalFileSink` (`src/main/observability/local-file-sink.ts`).
- **Rotation:** size-capped by the sink, default 10 MB per file and 10 files (`telemetry.ndjson`, `.1` ... `.9`), oldest deleted. Directory mode `0700`, file mode `0600`.
- **Consent gate:** `track()` order is shutdown gate, burst cap, consent (`resolveConsent`), schema validator, write. When consent is not `enabled`, nothing is written. The burst cap runs before the consent read on purpose. No code reads the file back, and no transport sends it anywhere.
- Local crash capture (`src/main/crash-reporting`) and "copy report" stay; submit and upload are gone.

## Removed subsystems

- **U1, telemetry transport:** PostHog client, `posthog-node`, the write-key build define; replaced by the local sink. Consent copy reworded.
- **U2, feedback and diagnostics upload:** feedback requests, crash-report submit, diagnostic bundle upload transports and their renderer UI.
- **U3, auto-updater:** `electron-updater`, the updater engine, IPC, RPC, menu entries, release channels, the renderer update UI, `dev-app-update.yml`, the electron-builder `publish` block, the Homebrew casks.
- **U4, star nag:** the GitHub star prompt service, IPC and renderer prompts.
- **U5, Orca Cloud:** account sign-in, the PKCE loopback callback, org members, cloud-linked profile sync.
- **U6, mobile:** the relay and push services, pairing, the mobile web bundle RPC surface, the settings pane, the `mobile/` app tree and its CI. The Mobile Emulator dev tool (`src/main/emulator`) is kept.
- **U7, network ingress:** the runtime WebSocket listener, pairing, the browser web client, and the network mode of `orca serve` / `orcad`.
- **U8, sharing and deep links:** skill and artifact cloud sharing, the `orca://` handler and builder `protocols`, `npx skills` registry installs, the plugin kill-list fetch and official marketplace seed.
- **U9, vendor usage polling:** rate-limit and quota polling, Claude OAuth token refresh, Codex reset-credit redemption. Replaced by a local statusline-fed state holder; session-file usage stats stay.
- **U10, git providers:** GitHub/GitLab/Bitbucket/Azure DevOps/Gitea/Jira/Linear handlers, IPC, RPC, CLI, store slices and renderer panels, `gh`/`glab` runners, hosted reviews. The git CLI stays.
- **U11, renderer remote loads:** website-favicon, GitHub-avatar and Google favicon-service icon sources; a strict CSP on the native renderer shells.
- **U12, cloud directory:** `cloud/`, its CI workflows, and lint/format ignore entries.
- **Cloud speech-to-text:** the OpenAI (GPT-4o transcribe) provider, its API-key store, IPC, preload and settings UI. Local speech models and their downloads stay. A persisted selection of a removed cloud model hydrates to no model selected.
- **U13, ephemeral VMs and VM recipes (B1):** the `orca vm` CLI, `EphemeralVmsPane`, `skill-guides/orca-per-workspace-env*`, `--recipe-json`/`--serve-recipe-json`/`--serve-project-root` on `orca serve`. `experimentalEphemeralVms` and the per-worktree checkout mode stay as inert persisted values.
- **U14, serve-update handoff (B2):** the supervisor handoff in `src/cli/runtime/launch.ts` and `notifyServeSupervisorReady`. `orca serve` remains a local headless runtime driven by the local CLI over the unix socket or named pipe.
- **U15, orcad (B3):** `src/main/orcad/**`, `src/main/ssh/orcad-*`, `src/shared/orcad-*`, the build-orcad scripts, the electron-builder orcad template, its CI, its operations doc, and `src/main/orcad/**` (the last two files, `orcad-health.ts` and `orcad-profile-state-telemetry.ts`, went with the Spec B closing sweep along with the `health` field of the serve readiness payload). The v1.4.311 merge also removed the orcad server-bundle, prebuild and template scripts under `config/scripts/orcad-distribution/` (only `prebuilds/pinned-node-downloads.mjs` stays, for the builder) and the AppImage `serve` launcher.
- **U16, transfer rails and pinned downloads (B4):** the `skills.install*` RPC family and upload methods, `skill-package-download.ts`, `skill-install-request-service.ts`, `runtime-archive-download.ts`, `pinned-runtime-materializer.ts`, `node-runtime-pin` and `check:node-runtime-pin`, and the WSL OpenCode vault reader (`opencode-wsl-runtime-preparation.ts`), so on Windows, session history, titles and prompts stored in a database inside WSL (OpenCode, ZCode, Hermes, Devin, Antigravity) are not read. `scrcpy-server-download.ts` and the speech-model download stay.
- **U17, remote runtime environments (B5):** the pairing client, `src/shared/pairing.ts` and fixtures, `src/shared/remote-runtime-*`, `ipc/runtime-environment*`, the runtime-environments pane, store and client, the remote-server-update client, the CLI remote dial (`websocket-transport.ts`, `ORCA_PAIRING_CODE`, `ORCA_ENVIRONMENT`, `orca environment`, `--host runtime:`), e2ee and `tweetnacl`. `activeRuntimeEnvironmentId` stays an inert, always-null field. **Not removed:** the renderer's remote-runtime terminal transport (`src/renderer/src/runtime/remote-runtime-*`, `components/terminal-pane/remote-runtime-pty-*`), the `runtime-environment-*` store slices and selectors, `src/shared/remote-runtime-*` and `runtime-environments.ts`, the preload `runtime-environments-bridge.ts`, and the orchestration federation modules (`rg -il federat src/main/runtime/orchestration`). Nothing can create a remote runtime environment, so none of it has a peer; see "What remains, and why".
- **U18, SSH (B6 and the closing sweep):** connection management, the SSH filesystem and PTY providers, the `SshGit*Provider` class chain, the git response and file stream readers, relay deploy, the SSH UI, IPC, preload and CLI, port forwarding, SOCKS and browser tunnels, SSH e2e and CI, the `docs/reference/ssh-*` docs, the `ssh2` runtime dependency and its packaged-runtime entry. The provider registries (`getSshGitProvider`, `getSshFilesystemProvider`, `getSshProvider`, PTY `sshProviders`) remain as stubs that always return `undefined`, so ~80 `if (connectionId)` callers stay byte-identical to upstream. `SshGitProvider` survives only as a type alias of `IGitProvider` plus the few members those callers name. **Not removed:** the dormant modules listed under "What remains, and why".
- **Removed from the v1.4.311 features (the third sync).** The bots, automations, MCP and plugin features arrived with cloud parts; the local parts stay:
  - **Bots:** local agents, group chats, schedules, memory and local tools stay. Connector apps (Slack, Google, GitHub, Linear, Telegram, Discord, Lark, Composio), webhooks, sharing with people, access requests, teammates, studio-hosted bots and asks to paired servers are gone.
  - **Automations:** schedules and manual runs stay. Runs triggered by a webhook or connector event are refused.
  - **MCP:** user-added servers stay, over stdio or loopback. Orca's own processes never connect to a hosted server (see I1), and the app does no OAuth sign-in for one. The catalog lists only apps that need no sign-in. An agent CLI that reads MCP URLs itself may still connect to a hosted URL the user added.
  - **MCP skills:** skills offered by MCP servers no longer appear as slash commands in Claude chats.
  - **Accounts and usage:** vendor usage polling, the Cursor, DeepSeek and similar credential panes, and usage readings for accounts inside WSL are gone. Claude and Codex accounts inside a WSL distro still work and need Node 18 or newer there. Live Claude usage comes only from running chats on the selected account, so switching accounts automatically at a usage limit has no usage readings to go by.
  - **Downloads:** the Bun runtime, the agent CLI updater, the browser extension web store, JSON schema downloads and cloud speech are gone.
  - **Agent state rules:** only the bundled rules are used. The module that downloaded newer ones is gone, and with it the `agentStateRulesPath` override file.
  - **Other:** the Tasks page and its button, hover previews of GitHub links and `#123` links, the VM environment doctor, AWS and 1Password secret sources, WSL project moves and the WSL hosts setting (off, upstream's supported state).
- **Hydration (B7):** `sshTargets`, `sshTargetGenerationCounter`, `deletedSshConfigAliases`, `removedSshTargetTombstones`, `sshRemotePtyLeases` and `sshPtyConsumerRecoveries` are deleted from a loaded profile; repos, project groups, folder workspaces, project host setups, worktree metadata, identity rows, session partitions and retirement namespaces that name an `ssh:`/`runtime:` host or a `connectionId` are dropped; the profile is marked dirty so the SQLite domain rows follow on the next complete write. The six keys stay in `PersistedState` as inert empty defaults.

- **Hydration, two cautions.** A repo id that exists both as a dropped remote repo and as a kept local repo keeps its local worktree metadata, aliases and presets, and a still-enabled automation of that repo is paused (`enabled: false`) until the user picks a host. The SSH browser cookie jars of a profile are left on disk: the orphan sweep is skipped because this build has no SSH targets to compare against.

## What remains, and why

The reachable network surface is now exactly I1's eight exceptions, plus the code of plugins the user installs. These are the deliberate remnants:

- **WSL relay survivors.** WSL is on-machine execution, so its two bundles stay: `src/wsl-guest/wsl-agent-hook-relay.ts` and `src/wsl-guest/wsl-browser-network-relay.ts`, built by `config/scripts/remote-host-build/wsl-guest/build-wsl-guest.mjs` into `out/relay/wsl` and shipped as `resources/relay`. Their import closure is the non-test files under `src/wsl-guest` (`transport/**` dispatcher and wire files, `agent-hooks/**`, `plugins/**`, `commands/preflight-handler.ts`, `commands/wsl-hook-fs-bridge.ts`, ...); upstream moved this tree from `src/relay` in v1.4.311. Nothing in them opens a socket to another machine. `src/main/ssh` keeps 13 non-test files, for three different reasons:
  - **WSL transport.** The Windows-side WSL hook relay manager (`src/main/agent-hooks/wsl-relay/wsl-hook-relay-*.ts`) drives the guest relay over `src/main/ssh/protocol/ssh-channel-multiplexer.ts`, which uses `ssh-multiplexer-transport-writer.ts` and `ssh-multiplexer-writer-lane-scheduler.ts` (frame and JSON-RPC types come from `src/wsl-guest/transport/wire/protocol.ts`). Re-derive this closure with `pnpm tc` and `pnpm run build:wsl-guest` after touching either bundle entry.
  - **Kept for persisted-data and identity code, not for WSL (4).** `ssh-connection-generation.ts` (the mutation-expectation guards in the filesystem write handlers and the SSH profile operations), `ssh-target-identity.ts` (worktree retirement namespaces), `ssh-target-id-migration.ts` and `removed-ssh-target-tombstone-retention.ts` (the SSH target-state operations in `persistence/leasing-ssh-ptys`). They go away with those operations.
  - **Dead seams (3).** `ssh-target-registry.ts` is the registry stub (`getActiveMultiplexer` and friends always return `undefined`, `connectRegisteredSshTarget` throws the typed unsupported error). `ssh-provider-authority.ts` serves the authority checks on `connectionId` branches; nothing registers an authority, so every check fails closed. `ssh-remote-platform.ts` holds the remote path helpers that the dormant AI Vault remote scanner and the remote repo clone and creation handlers import.
- **Inert types and keys.** `ExecutionHostKind`/`ExecutionHostId` keep `ssh`/`runtime`; `Repo.connectionId`/`executionHostId` and the folder-workspace and project-host-setup equivalents stay typed; the six SSH persisted keys and `activeRuntimeEnvironmentId` stay as empty/null defaults; `experimentalEphemeralVms` and the per-worktree checkout mode stay as dead settings. None can be set from any UI, IPC, RPC or CLI path.
- **Hook installers' file channel.** The managed agent-hook installers write through `HookSftp` (`src/main/agent-hooks/installation/remote/hook-sftp-channel.ts`), a small local type for the file calls they use. Only the WSL hook bridge implements it. `ssh2` and `@types/ssh2` are gone.
- **Dead persisted settings keys** from Spec A (`starNag*`, update UI fields, cloud-linked profile fields, mobile pairing settings, `groupBy: 'pr'`, `activeView` of `'artifacts'`/`'tasks'`) still hydrate to defaults.
- **Dormant SSH and remote-runtime code, kept for upstream-merge stability.** Re-derive with `git ls-files src | rg -i ssh`. About 120 non-test source files still carry an SSH name (11 in `src/main/ssh`; `git-ssh-policy-env.ts` is git's own `GIT_SSH_COMMAND` handling and stays by design), plus the remote-runtime and federation modules named under U17. All of it is statically reachable but runs only for an `ssh:`/`runtime:` host or a `connectionId`, which nothing can create and which profile load drops. The groups are: the SSH PTY output and model-admission pipeline (`src/main/ipc/ssh-pty-*`, `ipc/pty/**/ssh-*`), the Store lease and target operations (`persistence/leasing-ssh-ptys/*` and `persistence/loading-store/ssh-*`, kept because kept `if (connectionId)` branches in the PTY spawn, liveness and kill paths call the Store methods they install), the `ipc/ssh.ts` stub exports, AI Vault `ssh-session-list.ts` with the remote session scanner, `src/shared/ssh-*` types and helpers, and the renderer's `direct-ssh-*` recovery and `ssh` store slices. Removing a group means editing the byte-identical callers that the stub-registry design exists to keep, so each is deleted only together with its callers.
- **Doc citations in code comments.** Comments that explained the verdict vocabulary now cite `AGENTS.md` ("Execution Verdicts"). A few older comments still cite upstream design docs that this checkout never carried (for example `docs/mobile-*.md`); they are not Spec B damage.
- **Browser pane is unrestricted by design.** Anything the user loads in it is outside the invariants.
- **Agent CLIs** that Orca spawns reach their vendors on their own.
