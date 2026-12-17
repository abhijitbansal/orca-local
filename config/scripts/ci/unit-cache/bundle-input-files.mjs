import { isAbsolute, relative, resolve, sep } from 'node:path'
import { createWorkspaceSourceResolver } from '../../workspace/source-exports/workspace-source-exports.mjs'

const nativeAddons = {
  name: 'external-native-addons',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /\.node$/ }, ({ path }) => ({ path, external: true }))
  }
}

/** Every file esbuild reads to bundle these entry points, as root-relative paths. */
export async function collectBundleInputs({ root, entryPoints }) {
  const { build } = await import('esbuild')
  const workspace = createWorkspaceSourceResolver(root)
  const manifests = new Set()
  const workspaceSources = {
    name: 'workspace-source-exports',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^[^./]/ }, ({ path }) => {
        const source = workspace.resolve(path)
        if (!source) {
          return null
        }
        manifests.add(source.manifest)
        return { path: source.path }
      })
    }
  }
  const result = await build({
    absWorkingDir: root,
    entryPoints,
    bundle: true,
    write: false,
    outdir: resolve(root, '.bundle-inputs'),
    platform: 'node',
    format: 'esm',
    splitting: true,
    packages: 'external',
    loader: { '.svg': 'empty', '.png': 'empty', '.webp': 'empty', '.css': 'empty' },
    plugins: [workspaceSources, nativeAddons],
    metafile: true,
    logLevel: 'silent'
  })
  // esbuild parses every ancestor package.json; a checkout nested in another one must not fail on it.
  const warnings = result.warnings.filter(
    ({ location }) => !location || isInsideRoot(root, location.file)
  )
  if (warnings.length > 0) {
    throw new Error(warnings.map((warning) => warning.text).join('\n'))
  }
  return new Set([
    ...manifests,
    ...Object.keys(result.metafile.inputs).map((file) =>
      file.replaceAll('\\', '/').replace(/\?.*$/, '')
    )
  ])
}

function isInsideRoot(root, file) {
  const path = relative(root, resolve(root, file))
  return !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`)
}
