import ClockBlock from './components/ClockBlock'

function App(): React.JSX.Element {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-neutral-900">
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 px-8">
        <h1 className="text-2xl font-semibold tracking-tight">MyWorkSpace v2</h1>
        <p className="text-sm text-neutral-500">
          Electron · React · Node · Vite · TypeScript · Prisma · Tailwind CSS
        </p>
      </main>
      <ClockBlock />
    </div>
  )
}

export default App
