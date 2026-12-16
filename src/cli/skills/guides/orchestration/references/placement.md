# Placement

Folder workspaces are valid. `new-child` and `new-top-level` make Git worktrees,
never in a folder project; never `git init` a user's folder. From a multi-repo
folder workspace, `new-child` nests under the folder and needs `--repo` naming
the Git repo to create the worktree in.

Local `current`, `new-child` and `new-top-level` stay in the caller's project;
`new-child` also uses the caller's workspace as its parent. Omit `--repo` for
same-project Git work. Pass it for `new-child` or `new-top-level` from a folder
workspace, or to deliberately target another project on this computer. The
project visible in the app is not the caller's project. For direct
`worktree create`, likewise omit `--repo`/`--project` for same-project work and
use `--parent-worktree active` when requesting a child of the current
workspace.

```text
# Child of the current worktree.
ORCA orchestration worker-start --task <task_id> --worktree new-child --agent <agent> --setup run

# With no parent, in another project on this computer.
ORCA orchestration worker-start --task <task_id> --worktree new-top-level --repo id:<repoId> --name <name> --agent <agent> --setup run
```

`--name` is optional: without it Orca picks a name as it does for an unnamed
workspace, and the start output names the workspace it created.

## Which project

Use this when the work is for another project than the one you run in, or from
a workspace with no project. Otherwise skip it: `current` and `new-child`
already run in your project.

Work in an existing workspace skips these steps, whatever its project's kind, a
folder project included. Use your own with `--worktree current`, or the one the
user picked with its exact worktree selector, and pass no `--repo`. If that
selector does not resolve, stop and tell the user.

1. Find the project. `ORCA project setups --json` lists where each project is
   set up on this computer. A row is usable for a new worktree when
   `setupState` is `ready`, `repoId` is not empty, and `kind` is not `folder`.

2. Selector. For a new worktree (`new-child` or `new-top-level`), take `repoId`
   from the usable row and pass `--repo id:<repoId>`. If the user, or an
   earlier start in this Run, already chose a repo, use that exact repo while
   its row is still usable and do not ask again. Otherwise, with several usable
   rows, use the one whose `path` or `displayName` the user named, else ask.

3. Nothing usable. If the project is registered but not ready, or has no
   checkout, do not start it. Tell the user where it is registered and why it
   cannot be used.
