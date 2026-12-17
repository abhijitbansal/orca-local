/** How a bot waits on one GitHub Actions run: only a time can start an automation here, so it checks back. */
export function workflowWaitRecipe(orca: string): string {
  return [
    'To report on one GitHub Actions run, dispatch with `gh workflow run <workflow> -R github.com/<owner/repo> --ref <ref>` and keep its exact run link when it prints one.',
    'Without a link, ask for it; never choose the latest run or dispatch again to obtain one.',
    `Then save one reminder: \`${orca} automations create --bot <you> --name 'Run <id>' --once --by <expected finish plus margin> [--item <n>] --prompt '<run link and what to report>'\`.`,
    'Its prompt reads the run with `gh run view <id> -R github.com/<owner/repo> --json status,conclusion`, reports a finished run, and saves one more reminder while it is still running.',
    'If saving fails, say that nothing will check the run.'
  ].join(' ')
}
