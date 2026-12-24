import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useProfileNotes } from '../hooks/useProfileNotes';
import MyrleLogo from '../assets/myrtlelogo.png'
import BONITA from '../assets/BONITA.png'
import Me from '../assets/me.png';
import profile from '../assets/profile.png';
const StreetLampGlow = () => {
  return (
    <div className="street-lamp-scene is-active" aria-hidden="true">
      {/* Katawan ng poste (agad lalabas pag-dark mode) */}
      <div className="street-lamp-pole" />
      <div className="street-lamp-base" />
      <div className="street-lamp-arm" />

      {/* Ilaw & reflection (may delay na 450ms bago sumindi) */}
      <div className="street-lamp-cone" />
      <div className="street-lamp-head" />
      <div className="street-lamp-ground">
        <div className="street-lamp-reflection" />
      </div>
    </div>
  );
};

// Reusable Star SVG Icon
const StarIcon = ({ className = 'w-3.5 h-3.5 text-amber-400' }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

// Sample Client Reviews with Sample Profile Pictures (ready for backend later)
const CLIENT_REVIEWS = [
  {
    id: 1,
    name: 'Maria Clara Santos',
    role: 'School Administrator',
    avatar:
      MyrleLogo,
    rating: '5.0',
    quote:
      'Smooth enrollment workflow and super clean interface for our staff and parents.',
  },
  {
    id: 2,
    name: 'Anna Hermo',
    role: 'Business Owner',
    avatar:
      BONITA,
    rating: '4.9',
    quote:
      'Booking reservations and tracking inventory became effortless after launching the platform.',
  },
  {
    id: 3,
    name: 'Alyssa Reyes',
    role: 'Local business',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    rating: '5.0',
    quote:
      'Fast turnaround, sharp attention to UI detail, and reliable full-stack execution.',
  },
];

const Landing = () => {
  const { darkMode, playHoverSound, playBubbleSound } = useTheme();
  const [activeReview, setActiveReview] = useState(null);

  const {
    isHovered: isAvatarHovered,
    noteKey,
    currentNote,
    handleMouseEnter: handleAvatarEnter,
    handleMouseLeave: handleAvatarLeave,
    handleClick: handleAvatarClick,
  } = useProfileNotes(undefined, playBubbleSound);

  return (
    <div
      id="home"
      className="relative min-h-[calc(100vh-84px)] pp:min-h-[calc(100svh-76px)] flex flex-col items-center justify-between py-10 pp:py-8 tt:py-6 ss:py-5 px- tt:px-4 ss:px-3"
    >
      {darkMode && <StreetLampGlow />}

      {/* Center Hero Section */}
      <main className="order-2 relative z-10 my-auto flex flex-col items-center text-center w-full max-w-4xl pp:max-w-2xl tt:max-w-full mx-auto">
        <div
          onMouseEnter={handleAvatarEnter}
          onMouseLeave={handleAvatarLeave}
          onClick={handleAvatarClick}
          className="relative mb-6 tt:mb-4 ss:mb-3.5 inline-flex flex-col items-center cursor-pointer select-none"
        >
          {/* Outer Wrapper: Handles smooth fade-out kapag tapos na ang 3s */}
          <div
            className={`pointer-events-none absolute -top-14 tt:-top-12 ss:-top-11 left-1/2 -translate-x-1/2 z-20 transition-all duration-300 ease-out ${
              isAvatarHovered
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-2 scale-90'
            }`}
          >
            {/* Inner Bubble */}
            <div
              key={noteKey}
              className={`relative whitespace-nowrap rounded-2xl px-4 tt:px-3 ss:px-2.5 py-2 tt:py-1.5 text-sm tt:text-xs ss:text-[11px] font-normal origin-bottom animate-bubble-pop ${
                darkMode
                  ? 'bg-zinc-800/95 text-zinc-100 border border-white/10 shadow-[0_8px_20px_rgba(0,0,0,0.45)]'
                  : 'bg-[#F2F2F2] text-zinc-800 border border-black/5 shadow-[0_6px_18px_rgba(0,0,0,0.08)]'
              }`}
            >
              <span>{currentNote}</span>

              {/* Triangle Pointer */}
              <span
                className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 ${
                  darkMode
                    ? 'bg-zinc-800 border-r border-b border-white/10'
                    : 'bg-[#F2F2F2] border-r border-b border-black/5'
                }`}
              />
            </div>
          </div>

          {/* Steady Circular Profile Image */}
          <div className="w-36 h-36 pp:w-32 pp:h-32 tt:w-28 tt:h-28 xx:w-24 xx:h-24 ss:w-20 ss:h-20 rounded-full overflow-hidden shadow-sm">
            <img
              src={profile}
              alt="Christian Pretista Heje"
              className="w-full h-full object-contain grayscale contrast-110"
            />
          </div>
        </div>

        <p
          className={`text-xl pp:text-base tt:text-sm ss:text-xs font-thin tracking-tight mb-6 tt:mb-4 ss:mb-3 transition-colors duration-300 ${
            darkMode ? 'text-white' : 'text-black'
          }`}
        >
          Christian Pretista Heje
        </p>

        <h1
          className={`text-7xl pp:text-5xl tt:text-[2.35rem] xx:text-[1.95rem] ss:text-[1.68rem] font-normal tracking-tight leading-[1.12] tt:leading-[1.16] transition-colors duration-300 ${
            darkMode ? 'text-zinc-100' : 'text-zinc-800'
          }`}
        >
          <span className="inline-flex items-center justify-center flex-wrap gap-x-4 pp:gap-x-3 tt:gap-x-2 xx:gap-x-1.5 gap-y-1">
            <span>Full-stack</span>
            <svg
              className={`w-12 h-12 pp:w-10 pp:h-10 tt:w-7 tt:h-7 xx:w-6 xx:h-6 ss:w-5 ss:h-5 inline-block shrink-0 transition-colors duration-300 ${
                darkMode ? 'text-zinc-100' : 'text-zinc-800'
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 12 12 17 22 12" />
              <polyline points="2 17 12 22 17 19.5" />
              <line x1="20" y1="16" x2="20" y2="22" />
              <line x1="17" y1="19" x2="23" y2="19" />
            </svg>
            <span> AI Developer</span>
          </span>
        </h1>

        {/* Client Review Social Proof Pill (Responsive across pp, tt, xx, ss) */}
        <div
          onMouseLeave={() => setActiveReview(null)}
          className="relative mt-8 pp:mt-7 tt:mt-6 ss:mt-5 flex flex-col items-center w-full max-w-full"
        >
          {/* Hover / Tap Preview Popover ng Selected Client Review */}
          <div
            className={`pointer-events-none absolute -top-32 tt:-top-30 ss:-top-28 left-1/2 -translate-x-1/2 w-80 tt:w-[min(18.5rem,calc(100vw-2rem))] ss:w-[calc(100vw-1.5rem)] z-30 transition-all duration-200 ease-out ${
              activeReview
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-2 scale-95'
            }`}
          >
            {activeReview && (
              <div
                className={`relative rounded-2xl p-3.5 tt:p-3 ss:p-2.5 text-left backdrop-blur-md transition-colors ${
                  darkMode
                    ? 'bg-zinc-900/95 text-zinc-100 border border-white/10 shadow-[0_12px_30px_rgba(0,0,0,0.55)]'
                    : 'bg-white/95 text-zinc-800 border border-black/5 shadow-[0_10px_28px_rgba(0,0,0,0.1)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={activeReview.avatar}
                      alt={activeReview.name}
                      className="w-6 h-6 ss:w-5 ss:h-5 rounded-full object-cover shrink-0"
                    />
                    <div className="truncate">
                      <p className="text-xs ss:text-[11px] font-semibold truncate leading-none">
                        {activeReview.name}
                      </p>
                      <p
                        className={`text-[10px] ss:text-[9px] truncate mt-0.5 ${
                          darkMode ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {activeReview.role}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] ss:text-[10px] font-bold text-amber-400 shrink-0">
                    <StarIcon className="w-3 h-3 ss:w-2.5 ss:h-2.5 text-amber-400" />
                    <span>{activeReview.rating}</span>
                  </span>
                </div>

                <p
                  className={`text-xs ss:text-[11px] leading-relaxed ${
                    darkMode ? 'text-zinc-300' : 'text-zinc-600'
                  }`}
                >
                  &ldquo;{activeReview.quote}&rdquo;
                </p>

                {/* Pointer Arrow */}
                <span
                  className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 ${
                    darkMode
                      ? 'bg-zinc-900 border-r border-b border-white/10'
                      : 'bg-white border-r border-b border-black/5'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Main Compact Review Bar */}
          <div
            className={`inline-flex items-center gap-3.5 tt:gap-2.5 ss:gap-2 px-4 tt:px-3 ss:px-2.5 py-2 tt:py-1.5 rounded-full max-w-full transition-all duration-300 ${
              darkMode
                ? 'bg-zinc-900/70 border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                : ''
            }`}
          >
            {/* Overlapping Sample Client Profile Pictures */}
            <div className="flex -space-x-2 ss:-space-x-1.5 shrink-0">
              {CLIENT_REVIEWS.map((client, idx) => (
                <button
                  key={client.id}
                  type="button"
                  onMouseEnter={() => {
                    setActiveReview(client);
                    playHoverSound?.(0.95 + idx * 0.06);
                  }}
                  onClick={() =>
                    setActiveReview((prev) =>
                      prev?.id === client.id ? null : client
                    )
                  }
                  aria-label={`Review from ${client.name}`}
                  className={`w-8 h-8 tt:w-7 tt:h-7 ss:w-6 ss:h-6 rounded-full overflow-hidden ring-2 ss:ring-[1.5px] cursor-pointer transition-transform duration-200 hover:-translate-y-1 hover:scale-110 hover:z-10 ${
                    darkMode ? 'ring-zinc-950' : 'ring-white'
                  }`}
                >
                  <img
                    src={client.avatar}
                    alt={client.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            {/* 5 Stars & Happy Clients Text */}
            <div className="flex flex-col text-left leading-tight pr-1 ss:pr-0.5 min-w-0">
              <div className="flex items-center gap-1.5 ss:gap-1">
                <span
                  className={`text-xs ss:text-[11px] font-bold ${
                    darkMode ? 'text-zinc-100' : 'text-zinc-900'
                  }`}
                >
                  4.9/5
                </span>
                <span className="inline-flex items-center gap-0.5 ss:gap-[1px]">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon
                      key={i}
                      className="w-3 h-3 ss:w-2.5 ss:h-2.5 text-amber-400"
                    />
                  ))}
                </span>
              </div>
              <span
                className={`text-[11px] ss:text-[10px] font-medium mt-0.5 truncate ${
                  darkMode ? 'text-zinc-400' : 'text-zinc-500'
                }`}
              >
                98% Happy clients
              </span>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
};

export default Landing;