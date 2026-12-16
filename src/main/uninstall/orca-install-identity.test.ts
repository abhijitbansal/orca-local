import { describe, expect, it } from 'vitest'
import { resolveOrcaInstallIdentity, type OrcaInstallIdentityInput } from './orca-install-identity'

// Uninstalling this app must never name, or offer to remove, the official Orca installed beside it.
const OFFICIAL_PLIST = '<key>CFBundleIdentifier</key><string>com.stablyai.orca</string>'
const OWN_PLIST = '<key>CFBundleIdentifier</key><string>com.abhijitbansal.orca-local</string>'

function mac(apps: Record<string, string>): OrcaInstallIdentityInput {
  return {
    platform: 'darwin',
    isPackaged: true,
    exePath: '/Applications/Orca Local.app/Contents/MacOS/Orca',
    homeDir: '/Users/me',
    env: {},
    linuxPackageType: null,
    // Homebrew's official cask is installed too.
    exists: async (path) => path.startsWith('/opt/homebrew/Caskroom/orca'),
    listDir: async (dir) => (dir === '/Applications' ? Object.keys(apps) : []),
    readText: async (path) => apps[path.split('/')[2] ?? ''] ?? null
  }
}

function linux(type: 'deb' | 'rpm', files: string[]): OrcaInstallIdentityInput {
  return {
    platform: 'linux',
    isPackaged: true,
    exePath: '/opt/Orca Local/orca-ide',
    homeDir: '/home/me',
    env: {},
    linuxPackageType: type,
    exists: async (path) => files.includes(path)
  }
}

describe('resolveOrcaInstallIdentity beside official Orca', () => {
  it('reports the official Mac app as another build and offers no Homebrew command', async () => {
    expect(
      await resolveOrcaInstallIdentity(
        mac({ 'Orca.app': OFFICIAL_PLIST, 'Orca Local.app': OWN_PLIST })
      )
    ).toEqual({
      installKind: 'mac-app',
      appPath: '/Applications/Orca Local.app',
      removeAppCommand: null,
      otherOrcaBuildName: 'Orca'
    })
  })

  it('does not count its own Mac bundle as another build', async () => {
    const identity = await resolveOrcaInstallIdentity(mac({ 'Orca Local.app': OWN_PLIST }))
    expect(identity.otherOrcaBuildName).toBeNull()
  })

  it('names its own Linux package and reports the official one as another build', async () => {
    expect(
      await resolveOrcaInstallIdentity(
        linux('deb', ['/opt/Orca/orca-ide', '/opt/Orca Local/orca-ide'])
      )
    ).toMatchObject({
      removeAppCommand: 'sudo apt remove orca-local',
      otherOrcaBuildName: 'Orca (system package)'
    })
  })

  it('reports official Orca on Windows and never its own folder', async () => {
    const own = 'C:\\Users\\me\\AppData\\Local\\Programs\\orca-local\\Orca.exe'
    const official = 'C:\\Users\\me\\AppData\\Local\\Programs\\Orca\\Orca.exe'
    const windows = (files: string[]): OrcaInstallIdentityInput => ({
      platform: 'win32',
      isPackaged: true,
      exePath: own,
      homeDir: 'C:\\Users\\me',
      env: { LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local' },
      linuxPackageType: null,
      exists: async (path) => files.includes(path)
    })
    const alone = await resolveOrcaInstallIdentity(windows([own]))
    const beside = await resolveOrcaInstallIdentity(windows([own, official]))
    expect(alone.otherOrcaBuildName).toBeNull()
    expect(beside.otherOrcaBuildName).toBe('Orca in C:\\Users\\me\\AppData\\Local\\Programs\\Orca')
  })
})
