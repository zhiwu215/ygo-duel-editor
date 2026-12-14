import { join } from 'path'
import { configService } from './configService'

export function getGameScriptDirectories(): string[] {
  const { gameDirectory } = configService.get()
  if (!gameDirectory) return []
  const root = join(gameDirectory, 'script')
  return [root, join(gameDirectory, 'expansions', 'script')]
}
