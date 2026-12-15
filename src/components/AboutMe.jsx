import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useTypewriter } from '../hooks/useTypewriter';

// I-customize dito ang sarili mong bio & inline links
const ABOUT_PARAGRAPHS = [
  {
    segments: [{ text: 'Hi there 👋 ʕ•ᴥ•ʔ' }],
  },
  {
    segments: [
      { text: "I'm a full-stack developer and AI builder crafting clean, fast, and interactive web applications using " },
      { text: 'React', href: 'https://react.dev' },
      { text: ', ' },
      { text: 'Tailwind CSS', href: 'https://tailwindcss.com' },
      { text: ', and modern AI tools.' },
    ],
  },
  {
    segments: [
      {
        text: 'Over the past years, I’ve focused on building user-centered digital products, sleek interfaces, and scalable backend systems from concept to deployment.',
      },
    ],
  },
  {
    segments: [
      { text: 'Currently building projects at ' },
      { text: 'GitHub', href: 'https://github.com' },
      { text: ' and open for freelance collaborations, product builds, and creative web work.' },
    ],
  },
  {
    segments: [{ text: "Let's connect" }],
  },
];

const AboutMe = () => {
  const { darkMode, playHoverSound, playTypingSound } = useTheme();
  const [isPaused, setIsPaused] = useState(false);

  // Speed: 16ms per character (mabilis at natural basahin)
const { charCount, isFinished, skipToEnd } = useTypewriter(
    ABOUT_PARAGRAPHS,
    38,
    isPaused,
    playHoverSound
  );

  // Helper para hatiin ang visible characters per paragraph at segment
  let remainingChars = charCount;

  return (
    <section
      onClick={() => {
        // Kapag kinlick ang bakanteng space habang nagta-type, tatapusin agad ang text
        if (!isFinished) skipToEnd();
      }}
      className="w-full max-w-[540px] mx-auto px-6 pt-10 pb-24 text-left select-none"
    >
      {/* Optional subtle control bar (tulad ng play/skip sa top pill ng reference) */}
      {!isFinished && (
        <div className="mb-6 flex items-center gap-3 text-xs opacity-60">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPaused((prev) => !prev);
            }}
            className="cursor-pointer hover:opacity-100 transition-opacity"
          >
            {isPaused ? '▶ Resume' : '❚❚ Pause'}
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              skipToEnd();
            }}
            className="cursor-pointer hover:opacity-100 transition-opacity"
          >
            Skip
          </button>
        </div>
      )}

      {/* Sequential Typewriter Paragraphs */}
      <div
        className={`space-y-6 text-[15.5px] sm:text-[16px] leading-[1.7] font-normal tracking-[-0.01em] ${
          darkMode ? 'text-zinc-200' : 'text-zinc-800'
        }`}
      >
        {ABOUT_PARAGRAPHS.map((paragraph, pIdx) => {
          const fullParaText = paragraph.segments.map((s) => s.text).join('');
          const paraLen = fullParaText.length;

          // Kung hindi pa naaabot ng typing ang paragraph na ito, huwag munang i-render
          if (remainingChars <= 0) return null;

          const visibleInThisPara = Math.min(remainingChars, paraLen);
          const isCurrentlyTypingHere = remainingChars <= paraLen && !isFinished;
          remainingChars -= paraLen;

          let segRemaining = visibleInThisPara;

          return (
            <p key={pIdx}>
              {paragraph.segments.map((seg, sIdx) => {
                if (segRemaining <= 0) return null;
                const sliceText = seg.text.slice(0, segRemaining);
                segRemaining -= seg.text.length;

                if (seg.href) {
                  return (
                    <a
                      key={sIdx}
                      href={seg.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      onMouseEnter={() => playHoverSound(1.1)}
                      className={`underline underline-offset-4 decoration-1 transition-colors ${
                        darkMode
                          ? 'decoration-zinc-500 hover:text-white hover:decoration-white'
                          : 'decoration-zinc-400 hover:text-black hover:decoration-black'
                      }`}
                    >
                      {sliceText}
                    </a>
                  );
                }

                return <span key={sIdx}>{sliceText}</span>;
              })}

              {/* Blinking Typing Cursor sa dulo ng kasalukuyang tina-type na linya */}
              {isCurrentlyTypingHere && (
                <span
                  className={`inline-block w-[1.5px] h-[1.1em] ml-0.5 align-middle animate-pulse ${
                    darkMode ? 'bg-zinc-200' : 'bg-zinc-800'
                  }`}
                />
              )}
            </p>
          );
        })}
      </div>

      {/* Social Links (Lalabas nang smooth pagkatapos matapos mag-type ang "Let's connect") */}
      <div
        className={`mt-5 flex flex-wrap items-center gap-5 text-sm transition-all duration-500 ${
          isFinished
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        } ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}
      >
        <a
          href="https://t.me/yourusername"
          target="_blank"
          rel="noreferrer"
          onMouseEnter={() => playHoverSound(1.05)}
          className={`inline-flex items-center gap-1.5 transition-colors ${
            darkMode ? 'hover:text-white' : 'hover:text-zinc-900'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.02-1.96 1.25-5.54 3.69-.52.36-1 .53-1.42.52-.47-.01-1.37-.26-2.03-.48-.82-.27-1.47-.42-1.42-.88.03-.24.35-.49.96-.75 3.78-1.65 6.31-2.74 7.58-3.27 3.61-1.51 4.35-1.77 4.84-1.78.11 0 .35.03.5.16.13.1.17.24.18.34.02.07.02.21 0 .32z" />
          </svg>
          <span>Telegram</span>
        </a>

        <a
          href="https://linkedin.com/in/yourusername"
          target="_blank"
          rel="noreferrer"
          onMouseEnter={() => playHoverSound(1.1)}
          className={`inline-flex items-center gap-1.5 transition-colors ${
            darkMode ? 'hover:text-white' : 'hover:text-zinc-900'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
          <span>LinkedIn</span>
        </a>

        <a
          href="mailto:you@example.com"
          onMouseEnter={() => playHoverSound(1.15)}
          className={`inline-flex items-center gap-1.5 transition-colors ${
            darkMode ? 'hover:text-white' : 'hover:text-zinc-900'
          }`}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <span>Email</span>
        </a>
      </div>
    </section>
  );
};

export default AboutMe;