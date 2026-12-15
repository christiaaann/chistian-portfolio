import './App.css'
import { Route, Routes } from 'react-router-dom'
import MyProject from './components/MyProject'
import Home from './Home/Home'
import Resume from './components/Resume'
import { ThemeProvider } from './context/ThemeContext'

function App() {
  return (
    <ThemeProvider>
      <main>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/goProject' element={<MyProject />} />
          <Route path='/resume' element={<Resume />} />
        </Routes>
      </main>
    </ThemeProvider>
  );
}

export default App