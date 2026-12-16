import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { isStageTypingTarget } from '../lib/stage/stageNavigation'

export function useStageKeyboard(options: {
  enabled: boolean
  exitPath: string
  prevPath?: string | null
  nextPath?: string | null
}) {
  const navigate = useNavigate()
  const { enabled, exitPath, prevPath, nextPath } = options

  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === 'Escape' && exitPath) {
        e.preventDefault()
        navigate(exitPath)
        return
      }

      if (isStageTypingTarget(e.target)) return

      if (e.key === 'ArrowLeft' && prevPath) {
        e.preventDefault()
        navigate(prevPath)
        return
      }

      if (e.key === 'ArrowRight' && nextPath) {
        e.preventDefault()
        navigate(nextPath)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, exitPath, prevPath, nextPath, navigate])
}