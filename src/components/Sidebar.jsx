import React, { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

const PROFILE = {
  name: '',
  initials: '',
  email: 'christianheje001@gmail.com', // TODO: palitan ng email mo
  linkedin: 'https://linkedin.com',    // TODO: palitan ng LinkedIn URL mo
  timezone: 'GMT+8',
}

// Tabs na sakop ng scroll-wheel switching
const SCROLL_ORDER = ['home', 'projects', 'about']

const NAV_GROUPS = [
  {
    label: null,
    items: [
      { id: 'services', label: 'Services', icon: 'briefcase' },
      { id: 'webinars', label: 'Webinars', icon: 'video' },
      { id: 'courses', label: 'Courses', icon: 'book' },
      { id: 'shop', label: 'Shop', icon: 'bag' },
    ],
  },
  {
    label: 'Explore',
    items: [
      { id: 'links', label: 'Links', icon: 'link', count: 11 },
      { id: 'blog', label: 'Blog', icon: 'lines' },
      { id: 'gear', label: 'Gear', icon: 'laptop', count: 15 },
      { id: 'resources', label: 'Resources', icon: 'file' },
    ],
  },
  {
    label: 'Portfolio',
    items: [
      { id: 'about', label: 'More about me', icon: 'user' },
      { id: 'projects', label: 'Projects', icon: 'grid', count: 11 },
      { id: 'stack', label: 'Stack', icon: 'layers', count: 45 },
    ],
  },
]

/* -------------------------------------------------------------------------- */
/*                                   Icons                                    */
/* -------------------------------------------------------------------------- */

const ICONS = {
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </>
  ),
  video: (
    <>
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </>
  ),
  book: (
    <>
      <path d="M12 7v14" />
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </>
  ),
  bag: (
    <>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  lines: (
    <>
      <path d="M21 6H3" />
      <path d="M15 12H3" />
      <path d="M17 18H3" />
    </>
  ),
  laptop: (
    <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" />
  ),
  file: (
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  layers: (
    <>
      <path d="M12 2 2 7l10 5 10-5-10-5z" />
      <path d="m2 12 10 5 10-5" />
      <path d="m2 17 10 5 10-5" />
    </>
  ),
  contrast: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41-1.41" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
}

const Icon = ({ name, className = 'h-[18px] w-[18px]' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {ICONS[name]}
  </svg>
)

/* -------------------------------------------------------------------------- */
/*                               Grain texture                                */
/* -------------------------------------------------------------------------- */

// tone '0' = itim na batik (light), '1' = puting batik (dark)
const grain = (tone) =>
  `url("data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>
      <filter id='n'>
        <feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>
        <feColorMatrix values='0 0 0 0 ${tone} 0 0 0 0 ${tone} 0 0 0 0 ${tone} 9 0 0 0 -5.6'/>
      </filter>
      <rect width='100%' height='100%' filter='url(#n)'/>
    </svg>`)}")`

const GRAIN_LIGHT = grain('0')
const GRAIN_DARK = grain('1')

/* -------------------------------------------------------------------------- */
/*                                  Palette                                   */
/* -------------------------------------------------------------------------- */

const PALETTE = {
  dark: {
    bezel: 'border-white/[0.08] bg-[#121212] shadow-2xl shadow-black/60',
    body: 'border-white/[0.05] bg-[#1a1a1a] text-zinc-300',
    heading: 'text-zinc-100',
    muted: 'text-zinc-500',
    divider: 'border-white/[0.06]',
    navIdle: 'text-zinc-300 hover:bg-white/[0.04] hover:text-zinc-100',
    navActive: 'bg-white/[0.07] text-zinc-100',
    iconIdle: 'text-zinc-500 group-hover:text-zinc-200',
    iconActive: 'text-zinc-100',
    pill: 'border-white/[0.08] bg-[#222222] text-zinc-100 hover:border-white/[0.14] hover:bg-[#2a2a2a]',
    square: 'border-white/[0.07] bg-[#1f1f1f] text-zinc-400 hover:border-white/[0.14] hover:text-zinc-100',
    ghost: 'text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-100',
    grain: GRAIN_DARK,
    grainOpacity: 0.06,
    grainBlend: 'normal',
  },
  light: {
    bezel: 'border-zinc-200 bg-zinc-100 shadow-xl shadow-zinc-900/5',
    body: 'border-zinc-200/80 bg-white text-zinc-600',
    heading: 'text-zinc-900',
    muted: 'text-zinc-400',
    divider: 'border-zinc-200',
    navIdle: 'text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-900',
    navActive: 'bg-zinc-900/[0.06] text-zinc-950',
    iconIdle: 'text-zinc-400 group-hover:text-zinc-700',
    iconActive: 'text-zinc-900',
    pill: 'border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-zinc-300 hover:bg-white',
    square: 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900',
    ghost: 'text-zinc-400 hover:bg-zinc-900/[0.05] hover:text-zinc-900',
    grain: GRAIN_LIGHT,
    grainOpacity: 0.06,
    grainBlend: 'multiply',
  },
}

/* -------------------------------------------------------------------------- */
/*                                  Sidebar                                   */
/* -------------------------------------------------------------------------- */

const Sidebar = ({ activeTab, onTabChange }) => {
  const { darkMode, toggleDarkMode, playHoverSound } = useTheme()
  const t = darkMode ? PALETTE.dark : PALETTE.light

  const [collapsed, setCollapsed] = useState(false)
  const [pokes, setPokes] = useState(1932)
  const isScrolling = useRef(false)

  // Scroll-wheel tab switching
  useEffect(() => {
    const handleWheel = (e) => {
      const currentIndex = SCROLL_ORDER.indexOf(activeTab)
      if (currentIndex === -1 || isScrolling.current || Math.abs(e.deltaY) < 30) return

      const direction = e.deltaY > 0 ? 1 : -1
      const nextIndex = currentIndex + direction
      if (nextIndex < 0 || nextIndex >= SCROLL_ORDER.length) return

      const el =
        document.querySelector('[data-scroll-container]') || document.documentElement
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5
      const atTop = el.scrollTop <= 5

      if ((direction === 1 && atBottom) || (direction === -1 && atTop)) {
        isScrolling.current = true
        onTabChange(SCROLL_ORDER[nextIndex])
        setTimeout(() => {
          isScrolling.current = false
        }, 900)
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [activeTab, onTabChange])

  const renderNavItem = (item) => {
    const isActive = activeTab === item.id

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onTabChange(item.id)}
        onMouseEnter={() => playHoverSound(1.1)}
        title={collapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl py-2.5 text-[15px] transition-colors duration-200 ${
          collapsed ? 'justify-center px-0' : 'justify-between px-3'
        } ${isActive ? t.navActive : t.navIdle}`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            className={`shrink-0 transition-colors duration-200 ${
              isActive ? t.iconActive : t.iconIdle
            }`}
          >
            <Icon name={item.icon} />
          </span>
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>

        {!collapsed && item.count !== undefined && (
          <span className={`text-[13px] tabular-nums ${t.muted}`}>{item.count}</span>
        )}
      </button>
    )
  }

  return (
    <aside
      className={`fixed inset-y-3 left-3 z-50 flex flex-col rounded-[22px] border p-1.5 transition-[width] duration-300 ease-out ${
        collapsed ? 'w-[76px]' : 'w-[272px]'
      } ${t.bezel}`}
    >
      <div
        className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] border ${t.body}`}
      >
        {/* Grain layer, nasa likod ng content */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: t.grain,
            backgroundSize: '160px 160px',
            opacity: t.grainOpacity,
            mixBlendMode: t.grainBlend,
          }}
        />

        <div
          className={`relative z-10 flex min-h-0 flex-1 flex-col ${
            collapsed ? 'p-3' : 'p-4'
          }`}
        >
          {/* Header: pangalan + collapse toggle */}
          <div
            className={`mb-6 flex items-center ${
              collapsed ? 'flex-col gap-4' : 'justify-between gap-2'
            }`}
          >
            <button
              type="button"
              onClick={() => onTabChange('home')}
              onMouseEnter={() => playHoverSound(1.0)}
              title={PROFILE.name}
              className={`min-w-0 cursor-pointer truncate text-[17px] font-semibold tracking-tight ${t.heading}`}
            >
              {collapsed ? PROFILE.initials : PROFILE.name}
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((p) => !p)}
              onMouseEnter={() => playHoverSound(1.2)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand' : 'Collapse'}
              className={`cursor-pointer rounded-lg p-1.5 transition-colors ${t.ghost}`}
            >
              <Icon name="panel" className="h-4 w-4" />
            </button>
          </div>

          {/* Contact CTA */}
          <a
            href={`mailto:${PROFILE.email}`}
            onMouseEnter={() => playHoverSound(1.2)}
            title="Contact"
            className={`mb-6 flex items-center gap-3 rounded-full border py-3 text-[15px] font-medium transition-colors duration-200 ${
              collapsed ? 'justify-center px-0' : 'px-5'
            } ${t.pill}`}
          >
            <Icon name="mail" />
            {!collapsed && <span>Contact</span>}
          </a>

          {/* Navigation */}
          <nav className="flex-1 min-h-0 space-y-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV_GROUPS.map((group, gi) => (
              <div key={gi} className="space-y-1">
                {gi > 0 &&
                  (collapsed ? (
                    <div className={`mx-3 mb-2 border-t ${t.divider}`} />
                  ) : (
                    <p className={`px-3 pb-2 text-[13px] ${t.muted}`}>{group.label}</p>
                  ))}
                {group.items.map(renderNavItem)}
              </div>
            ))}
          </nav>

          {/* Poke row */}
          <div
            className={`mt-5 flex items-center ${
              collapsed ? 'flex-col gap-3' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <div className="pl-1">
                <p className={`text-[13px] ${t.muted}`}>Pokes this month</p>
                <p className={`text-[15px] font-medium tabular-nums ${t.heading}`}>
                  {pokes.toLocaleString()}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPokes((p) => p + 1)}
              onMouseEnter={() => playHoverSound(1.3)}
              title="Poke"
              aria-label="Poke"
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[15px] font-medium transition-all duration-150 active:scale-95 ${t.pill}`}
            >
              <span className="text-base leading-none">👉</span>
              {!collapsed && <span>Poke</span>}
            </button>
          </div>

          {/* Footer: timezone + utility buttons */}
          <div
            className={`mt-6 flex items-center ${
              collapsed ? 'flex-col gap-3' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <span className={`pl-1 text-[13px] tabular-nums ${t.muted}`}>
                {PROFILE.timezone}
              </span>
            )}

            <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
              <button
                type="button"
                onClick={toggleDarkMode}
                onMouseEnter={() => playHoverSound(1.25)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                title={darkMode ? 'Light mode' : 'Dark mode'}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors ${t.square}`}
              >
                <Icon name={darkMode ? 'contrast' : 'sun'} className="h-4 w-4" />
              </button>

              <a
                href={`mailto:${PROFILE.email}`}
                onMouseEnter={() => playHoverSound(1.2)}
                aria-label="Email"
                title="Email"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${t.square}`}
              >
                <Icon name="mail" className="h-4 w-4" />
              </a>

              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                onMouseEnter={() => playHoverSound(1.2)}
                aria-label="LinkedIn"
                title="LinkedIn"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${t.square}`}
              >
                <Icon name="linkedin" className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar