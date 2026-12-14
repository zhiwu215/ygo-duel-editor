import { useEffect, useState, type JSX } from 'react'

export function GameResourceNotice(): JSX.Element | null {
  const [message, setMessage] = useState('')
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const unsubscribe = window.api.onGameResourceStatus((text) => {
      clearTimeout(timer)
      setMessage(text)
      timer = setTimeout(() => setMessage(''), 4000)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])
  if (!message) return null
  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-lg bg-foreground px-4 py-2 text-sm text-background shadow-lg"
    >
      {message}
    </div>
  )
}
