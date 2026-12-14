import { isCustomSyncCdbPath } from './gameContent'

export function gameResourceChange(
  event: 'change' | 'rename',
  filename: string | null
): 'resources' | 'image' | null {
  if (!filename) return 'resources'
  const path = filename.replaceAll('\\', '/').toLowerCase()
  if (isCustomSyncCdbPath(path)) return null
  if (/^(expansions\/pics|pics|hdpics\/jp|picture\/art)(\/.*\.(jpe?g|png|webp))?$/.test(path)) {
    return 'image'
  }
  if (/\.(cdb|lua)$/.test(path) || /(^|\/)script\.zip$/.test(path)) return 'resources'
  if (
    event === 'rename' &&
    /^(expansions|data\/locales|data|script|expansions\/script)$/.test(path)
  )
    return 'resources'
  return null
}
