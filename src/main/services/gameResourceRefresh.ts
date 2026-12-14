import type { WebContents } from 'electron'
import { watch, type FSWatcher } from 'fs'
import { gameResourceChange } from './gameResourceChange'
import { isValidCdb } from '../db/cdbConnections'
import { cdbService } from '../db/cdbService'
import { broadcastToWindows } from './broadcast'
import { configService } from './configService'
import { invalidateScriptReaders } from './duel/ocgcore-engine'
import { currentLanguagePacks } from './extraCdbLanguage'
import {
  currentBundledCdbPaths,
  enabledExtraCdbPaths,
  invalidateGameContentScan
} from './gameContent'
import { imageService } from './imageService'

const QUIET_MS = 1500
let watcher: FSWatcher | undefined
let timer: NodeJS.Timeout | undefined
let imageTimer: NodeJS.Timeout | undefined
let busy = false
let pending = false
let requester: WebContents | undefined

function notify(message: string): void {
  if (requester && !requester.isDestroyed()) requester.send('game:resource-status', message)
  if (!pending) requester = undefined
}

function schedule(retries = 2): void {
  clearTimeout(timer)
  timer = setTimeout(() => reload(retries), QUIET_MS)
}

export function setGameResourcesBusy(active: boolean): void {
  busy = active
  if (!busy && pending) reload(2)
}

export function requestGameReload(sender: WebContents): void {
  requester = sender
  reload(0)
}

function reload(retries: number): void {
  clearTimeout(timer)
  clearTimeout(imageTimer)
  if (busy) {
    pending = true
    if (retries === 0) notify('将在退出规则校验或回放后重新加载游戏资源')
    return
  }
  pending = false
  const { gameDirectory, cdbPath } = configService.get()
  if (!gameDirectory || !cdbPath) return notify('请先设置游戏主目录')
  try {
    invalidateGameContentScan(gameDirectory)
    const bundled = currentBundledCdbPaths()
    if (
      !bundled.every(isValidCdb) ||
      !cdbService.open(cdbPath, bundled, enabledExtraCdbPaths(), currentLanguagePacks())
    ) {
      throw new Error('无法读取游戏卡库')
    }
    invalidateScriptReaders()
    imageService.invalidateCardImageCache()
    broadcastToWindows('cdb:updated')
    broadcastToWindows('image:updated')
    notify('游戏资源已重新加载')
  } catch (error) {
    if (retries > 0) return schedule(retries - 1)
    console.error('[GameResources] reload failed', error)
    notify('游戏资源加载失败，请检查卡库并在更新完成后重试')
  }
}

export function watchGameResources(dir?: string): void {
  clearTimeout(imageTimer)
  watcher?.close()
  watcher = undefined
  clearTimeout(timer)
  pending = false
  requester = undefined
  if (!dir) return
  const failed = (error: Error): void => {
    console.warn('[GameResources] watch failed', error)
  }
  try {
    watcher = watch(dir, { recursive: true, persistent: false }, (event, filename) => {
      const change = gameResourceChange(event, filename)
      if (change === 'resources') schedule()
      if (change === 'image') {
        clearTimeout(imageTimer)
        imageTimer = setTimeout(() => {
          imageService.invalidateCardImageCache()
          broadcastToWindows('image:updated')
        }, QUIET_MS)
      }
    })
    watcher.on('error', failed)
  } catch (error) {
    failed(error as Error)
  }
}
