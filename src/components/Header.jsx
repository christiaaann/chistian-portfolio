
import React, { useEffect, useRef } from 'react'
import { useTheme } from '../context/ThemeContext'

const NAV_ITEMS = [
  { id: 'home', label: 'Home', pitch: 1.05 },
  { id: 'projects', label: 'Projects', pitch: 1.1 },
  { id: 'about', label: 'About', pitch: 1.15 },
]

const Header = ({ activeTab, onTabChange }) => {
  const { darkMode, toggleDarkMode, playHoverSound } = useTheme()

  const isScrolling = useRef(true)

  useEffect(() => {
    const handleWheel = (e) => {
      const currentIndex = NAV_ITEMS.findIndex(
        (item) => item.id === activeTab
      )

      if (currentIndex === -1 || isScrolling.current) return
      if (Math.abs(e.deltaY) < 30) return

      const direction = e.deltaY > 0 ? 1 : -1
      const nextIndex = currentIndex + direction

      if (nextIndex < 0 || nextIndex >= NAV_ITEMS.length) return

      const scrollContainer =
        document.querySelector('[data-scroll-container]') ||
        document.documentElement

      const isAtBottom =
        scrollContainer.scrollTop + scrollContainer.clientHeight >=
        scrollContainer.scrollHeight - 5

      const isAtTop = scrollContainer.scrollTop <= 5

      if (direction === 1 && isAtBottom) {
        isScrolling.current = true
        onTabChange(NAV_ITEMS[nextIndex].id)
      } else if (direction === -1 && isAtTop) {
        isScrolling.current = true
        onTabChange(NAV_ITEMS[nextIndex].id)
      }

      if (isScrolling.current) {
        setTimeout(() => {
          isScrolling.current = false
        }, 900)
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })

    return () => {
      window.removeEventListener('wheel', handleWheel)
    }
  }, [activeTab, onTabChange])

  return (
   <header className="fixed top-0 left-0 z-50 w-full flex justify-center py-4 pointer-events-none">
 <nav
  className={`pointer-events-auto glass-dock glass-pill inline-flex items-center gap-4 px-5 py-2.5 text-sm transition-colors duration-300 ${
          darkMode
            ? 'text-zinc-300 bg-zinc-900/75 border border-white/10'
            : 'text-zinc-600 bg-white/75 border border-black/5'
        }`}
      >
        <button
          onClick={toggleDarkMode}
          onMouseEnter={() => playHoverSound(1.25)}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
          className={`relative z-10 transition-colors flex items-center justify-center cursor-pointer ${
            darkMode ? 'hover:text-white' : 'hover:text-zinc-950'
          }`}
        >
          {darkMode ? (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
            </svg>
          )}
        </button>

        <span
          className={`relative z-10 h-4 w-[1px] ${
            darkMode ? 'bg-zinc-600/50' : 'bg-zinc-400/40'
          }`}
        />

        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              onMouseEnter={() => playHoverSound(item.pitch)}
              className={`relative z-10 transition-colors font-medium cursor-pointer ${
                isActive
                  ? darkMode
                    ? 'text-white'
                    : 'text-zinc-950'
                  : darkMode
                  ? 'hover:text-white'
                  : 'hover:text-zinc-950'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}

export default Header
