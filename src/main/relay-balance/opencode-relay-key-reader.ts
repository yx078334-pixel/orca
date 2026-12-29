import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parse as parseJsonc, type ParseError } from 'jsonc-parser'
import { readOpenCodeRelayApiKey } from '#shared/agent-accounts/relay-balance/opencode-relay-key'
import type { RelayProviderConfig } from '#shared/agent-accounts/relay-balance/relay-balance-types'
import { resolveOpenCodeConfigDirectory } from '#shared/agent-launch/plugins/opencode/opencode-config-directory'

function parseConfig(text: string): unknown {
  const errors: ParseError[] = []
  const value: unknown = parseJsonc(text.replace(/^\uFEFF/, ''), errors, {
    allowTrailingComma: true
  })
  return errors.length === 0 ? value : null
}

async function readConfigFile(path: string): Promise<unknown> {
  try {
    return parseConfig(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

export async function readOpenCodeRelayKey(
  provider: RelayProviderConfig
): Promise<{ apiKey: string; providerId: string } | null> {
  const home = homedir()
  const configDir = resolveOpenCodeConfigDirectory(process.env, home, 'opencode')
  const files = [
    join(configDir, 'opencode.json'),
    join(configDir, 'opencode.jsonc'),
    join(home, '.config', 'opencode', 'opencode.json'),
    join(home, '.config', 'opencode', 'opencode.jsonc')
  ]
  for (const file of new Set(files)) {
    const config = await readConfigFile(file)
    const match = readOpenCodeRelayApiKey(config, provider)
    if (match) {
      return match
    }
  }
  return null
}
