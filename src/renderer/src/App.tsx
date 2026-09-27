import { useState } from 'react'
import ClockBlock from './components/layout/ClockBlock'
import Navigator, { type ViewId } from './components/layout/Navigator'
import TitleBar from './components/layout/TitleBar'
import PatientsView from './components/patients/PatientsView'
import HomeView from './components/views/HomeView'
import JournalsView from './components/views/JournalsView'

const VIEW_COMPONENTS: Record<ViewId, () => React.JSX.Element> = {
  home: HomeView,
  patients: PatientsView,
  journals: JournalsView
}

function App(): React.JSX.Element {
  const [activeView, setActiveView] = useState<ViewId>('home')
  const ViewComponent = VIEW_COMPONENTS[activeView]

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-white text-neutral-900">
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <Navigator activeView={activeView} onSelect={setActiveView} />
          <main className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 px-8">
            <ViewComponent />
          </main>
        </div>
        <ClockBlock />
      </div>
    </div>
  )
}

export default App
