import { useEffect, useState } from 'react'

function MinimizeIcon(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="h-[10px] w-[10px]" viewBox="0 0 10 10">
      <path d="M0.75 5.5h8.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.1" />
    </svg>
  )
}

function MaximizeIcon(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="h-[10px] w-[10px]" viewBox="0 0 10 10">
      <rect
        x="0.7"
        y="0.7"
        width="8.6"
        height="8.6"
        rx="0.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    </svg>
  )
}

function RestoreIcon(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="h-[10px] w-[10px]" viewBox="0 0 10 10">
      <rect
        x="3.4"
        y="0.6"
        width="6"
        height="6"
        rx="0.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <rect
        x="0.6"
        y="3.4"
        width="6"
        height="6"
        rx="0.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    </svg>
  )
}

function CloseIcon(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="h-[10px] w-[10px]" viewBox="0 0 10 10">
      <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeLinecap="round" strokeWidth="1.1" />
    </svg>
  )
}

const controlButtonClassName =
  'flex h-full w-[46px] items-center justify-center text-neutral-500 outline-none ' +
  'transition-colors duration-100 hover:bg-neutral-200/80 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200/80'

const closeButtonClassName =
  'flex h-full w-[46px] items-center justify-center text-neutral-500 outline-none ' +
  'transition-colors duration-100 hover:bg-[#e81123] hover:text-white ' +
  'focus-visible:bg-[#e81123] focus-visible:text-white'

export default function TitleBar(): React.JSX.Element {
  const controls = window.api.windowControls
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    let cancelled = false

    void controls.isMaximized().then((value) => {
      if (!cancelled) setIsMaximized(value)
    })

    const unsubscribe = controls.onMaximizedChange(setIsMaximized)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [controls])

  return (
    <header className="app-region-drag flex h-9 shrink-0 select-none items-stretch border-b border-neutral-200 bg-white">
      <div className="flex min-w-0 flex-1 items-center pl-3">
        <span className="truncate text-xs font-medium tracking-wide text-neutral-600">
          MyWorkSpace v2
        </span>
      </div>

      <div className="app-region-no-drag flex items-stretch">
        <button
          type="button"
          aria-label="Свернуть окно"
          title="Свернуть"
          onClick={controls.minimize}
          className={controlButtonClassName}
        >
          <MinimizeIcon />
        </button>
        <button
          type="button"
          aria-label={isMaximized ? 'Восстановить окно' : 'Развернуть окно'}
          title={isMaximized ? 'Восстановить' : 'Развернуть'}
          onClick={controls.toggleMaximize}
          className={controlButtonClassName}
        >
          {isMaximized ? <RestoreIcon /> : <MaximizeIcon />}
        </button>
        <button
          type="button"
          aria-label="Закрыть окно"
          title="Закрыть"
          onClick={controls.close}
          className={closeButtonClassName}
        >
          <CloseIcon />
        </button>
      </div>
    </header>
  )
}
