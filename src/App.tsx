import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Home } from './pages/Home'
import { Setup } from './pages/Setup'
import { TournamentView } from './pages/TournamentView'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/tournament/:id" element={<TournamentView />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App