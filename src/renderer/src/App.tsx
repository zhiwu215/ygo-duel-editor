import React, { useEffect } from 'react'
import { GameResourceNotice } from './components/GameResourceNotice'
import { Header } from './components/Header/Header'
import { RightSidebar } from './components/RightSidebar/RightSidebar'
import { DuelBoard } from './components/Board/DuelBoard'
import { LeftSidebar } from './components/LeftSidebar/LeftSidebar'
import { DeckEditorApp } from './components/DeckEditor/DeckEditorApp'
import { CardNoteApp } from './components/LeftSidebar/CardNoteApp'
import { SettingsApp } from './components/Settings/SettingsApp'
import { TextLibraryApp } from './components/TextLibrary/TextLibraryApp'
import { CdbSetupModal } from './components/CardSearch/CdbSetupModal'
import { CustomCardEditorDialog } from './components/CustomCard/CustomCardEditorDialog'
import { GameLanguageDialog } from './components/Settings/components/GameLanguageDialog'
import { useConfigStore } from './stores/useConfigStore'
import { useUpdateStore } from './stores/useUpdateStore'
import { useDuelEngineStore } from './stores/useDuelEngineStore'
import { useDeckEditorStore } from './stores/useDeckEditorStore'
import { useCustomCardStore } from './stores/useCustomCardStore'
import { useDuelDocumentAutosave } from './hooks/useDuelDocumentAutosave'

function AppModals(): React.JSX.Element {
  return (
    <>
      <CustomCardEditorDialog />
      <CdbSetupModal />
      <GameLanguageDialog />
    </>
  )
}

function DuelWorkspace(): React.JSX.Element {
  useDuelDocumentAutosave()
  useEffect(() => {
    const busy = (): boolean => {
      const { loading, isInitialized } = useDuelEngineStore.getState()
      return loading || isInitialized
    }
    let active = busy()
    window.api.setGameResourcesBusy(active)
    return useDuelEngineStore.subscribe(() => {
      const next = busy()
      if (active === next) return
      active = next
      window.api.setGameResourcesBusy(active)
    })
  }, [])
  return (
    <div className="flex flex-col h-screen w-screen bg-background text-foreground overflow-hidden">
      <Header />
      <GameResourceNotice />

      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar />

        <DuelBoard />

        <RightSidebar />
      </div>

      <AppModals />
    </div>
  )
}

export function App(): React.JSX.Element {
  const { loadConfig, isLoaded } = useConfigStore()
  const loadTimingPolicy = useDuelEngineStore((s) => s.loadTimingPolicy)
  const isDeckEditor = window.location.hash === '#deck-editor'
  const isSettingsWindow = window.location.hash.startsWith('#settings')
  const isCardNotes = window.location.hash === '#card-notes'
  const isTextLibrary = window.location.hash === '#text-library'

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  useEffect(() => {
    void useUpdateStore.getState().init()
  }, [])

  useEffect(() => {
    if (isLoaded) void loadTimingPolicy()
  }, [isLoaded, loadTimingPolicy])

  useEffect(() => {
    if (!window.api?.onDataDirectoryChanged) return
    return window.api.onDataDirectoryChanged(() => {
      void useDeckEditorStore.getState().fetchDeckList()
      void useCustomCardStore.getState().load()
    })
  }, [])

  if (isSettingsWindow) {
    return (
      <>
        <SettingsApp />
        <GameResourceNotice />
      </>
    )
  }

  if (isTextLibrary) {
    return <TextLibraryApp />
  }

  if (isCardNotes) {
    return (
      <>
        <CardNoteApp />
        <AppModals />
      </>
    )
  }

  if (isDeckEditor) {
    return (
      <>
        <DeckEditorApp />
        <AppModals />
      </>
    )
  }

  return <DuelWorkspace />
}

export default App
