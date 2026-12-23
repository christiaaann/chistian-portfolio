// src/components/Showcase.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import myrtleImg from '../assets/MYRTLE.png';
import bonitaImg from '../assets/BONITA.png';

const PROJECTS = [
  {
    id: 'myrtle',
    slug: 'myrtle-enrollment',
    title: 'Myrtle Christian School Enrollment System',
    short: 'School enrollment and student records',
    year: '2026',
    status: 'Internship project',
    image: myrtleImg,
    summary:
      'A web-based enrollment and student records system for Myrtle Christian School Inc. Built during my internship at Aimble IT Solutions, January to April 2026.',
    featuresLabel: 'What it does',
    features: [
      'Student enrollment management',
      'Payment tracking and balance monitoring',
      'Student photo uploads',
      'Admin dashboard and account management',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'Firebase', 'Express', 'Cloudinary'],
    url: null,
  },
  {
    id: 'bonita',
    slug: 'bonita-rental',
    title: 'Bonita Rental System',
    short: 'Bookings, scheduling, and deposits',
    year: null,
    status: 'Project',
    image: bonitaImg,
    summary:
      'A rental management platform for apparel and gown rental businesses, from customer records to returns and refunds.',
    featuresLabel: 'What it does',
    features: [
      'Rental booking and reservation approval',
      'Scheduling, fittings, and returns',
      'Deposit and refund tracking',
      'Overdue rental monitoring',
      'Admin and user dashboards',
    ],
    stack: ['React', 'Node.js', 'Express', 'MySQL', 'Cloudinary'],
    url: null,
  },
  {
    id: 'tamang-hula',
    slug: 'tamang-hula',
    title: 'Tamang Hula',
    short: 'Filipino picture-word puzzle game',
    year: null,
    status: 'Team project',
    image: null,
    tone: '#24344a',
    summary:
      'An educational word recognition game inspired by 4 Pics 1 Word. I led a four-member team and handled the programming, system design, and documentation.',
    featuresLabel: 'What it does',
    features: ['Picture-based word puzzles', 'Filipino vocabulary learning', 'Interactive gameplay'],
    stack: [],
    url: null,
  },
  {
    id: 'docutools',
    slug: 'docutools',
    title: 'DocuTools',
    short: 'PDF utility, in development',
    year: null,
    status: 'In development',
    image: null,
    tone: '#3a2e26',
    summary:
      'A web-based PDF utility inspired by online PDF editing platforms. This project is still in progress.',
    featuresLabel: 'Planned features',
    features: ['PDF text editing', 'Merging and splitting', 'Compression', 'Document management'],
    stack: [],
    url: null,
  },
];

const STEPS = [
  {
    title: 'Understand the work',
    text: 'I start with how your team works today, who uses the system, and what should get easier.',
  },
  {
    title: 'Plan before coding',
    text: 'I map the screens and data first, so the build stays focused on what matters.',
  },
  {
    title: 'Build in small parts',
    text: 'Each feature is tested with real use before the next one starts.',
  },
  {
    title: 'Launch and improve',
    text: 'After launch, I fix issues and adjust based on how people actually use it.',
  },
];

const tokens = (dark) =>
  dark
    ? {
        text: 'text-zinc-100',
        muted: 'text-zinc-400',
        line: 'border-white/10',
        card: 'bg-zinc-900/70 border-white/10',
        soft: 'bg-white/5',
        chip: 'border-white/15 text-zinc-300',
        track: 'bg-white/15',
        thumb: 'bg-zinc-100',
        panel: 'bg-zinc-950 border-white/10',
        bar: 'bg-zinc-900/80',
        backdrop: 'bg-black/60',
        primary: 'bg-zinc-100 text-zinc-900 hover:bg-white',
      }
    : {
        text: 'text-zinc-900',
        muted: 'text-zinc-500',
        line: 'border-zinc-200',
        card: 'bg-white border-zinc-200',
        soft: 'bg-zinc-100',
        chip: 'border-zinc-300 text-zinc-700',
        track: 'bg-zinc-300',
        thumb: 'bg-zinc-900',
        panel: 'bg-white border-zinc-200',
        bar: 'bg-zinc-50',
        backdrop: 'bg-black/30',
        primary: 'bg-zinc-900 text-white hover:bg-zinc-700',
      };

// Card face: the project image, or initials on a solid color when there is no image
const Cover = ({ project }) => {
  if (project.image) {
    return <img src={project.image} alt="" className="h-full w-full object-cover" />;
  }
  const initials = project.title
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 3);
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ background: project.tone }}>
      <span className="text-6xl font-semibold tracking-tight text-white/25">{initials}</span>
    </div>
  );
};

// 3D carousel. The active card is centered, neighbors recede, and a scrubber picks a project.
const Coverflow = ({ items, t, onOpen, enabled }) => {
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef(null);
  const last = items.length - 1;

  // Arrow keys move the carousel, unless the visitor is typing or a dialog is open
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, i - 1));
      if (e.key === 'ArrowRight') setActive((i) => Math.min(last, i + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, last]);

  const pickFromPointer = (clientX) => {
    const rect = trackRef.current.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setActive(Math.round(pct * last));
  };

  const cardStyle = (i) => {
    const d = i - active;
    const abs = Math.abs(d);
    const hidden = abs > 2;
    return {
      transform: `translateX(${d * 60}%) translateZ(${-abs * 140}px) rotateY(${-d * 16}deg) scale(${1 - abs * 0.08})`,
      opacity: hidden ? 0 : 1 - abs * 0.3,
      zIndex: 10 - abs,
      pointerEvents: hidden ? 'none' : 'auto',
    };
  };

  return (
    <div>
      <div className="relative h-[340px] [perspective:1200px] sm:h-[380px]">
        {items.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => (i === active ? onOpen(p) : setActive(i))}
            aria-label={i === active ? `Open ${p.title}` : `Show ${p.title}`}
            aria-current={i === active ? 'true' : undefined}
            style={cardStyle(i)}
            className={`absolute inset-0 m-auto h-[290px] w-[min(500px,76vw)] overflow-hidden rounded-2xl border text-left shadow-xl motion-safe:transition-[transform,opacity] motion-safe:duration-500 motion-safe:ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${t.card}`}
          >
            <Cover project={p} />
            <div className="absolute inset-x-0 bottom-0 bg-black/55 px-5 py-4 backdrop-blur-sm">
              <p className="text-base font-semibold text-white">{p.title}</p>
              <p className="mt-0.5 text-xs text-white/70">{p.short}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Scrubber */}
      <div className="mx-auto mt-8 max-w-md px-2">
        <div
          ref={trackRef}
          role="slider"
          aria-label="Choose a project"
          aria-valuemin={1}
          aria-valuemax={items.length}
          aria-valuenow={active + 1}
          tabIndex={0}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            pickFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging) pickFromPointer(e.clientX);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          className="relative h-6 cursor-pointer touch-none select-none"
        >
          <div className={`absolute inset-x-0 top-1/2 h-px -translate-y-1/2 ${t.track}`} />
          <div
            className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow ${t.thumb} ${
              dragging ? '' : 'motion-safe:transition-[left] motion-safe:duration-300'
            }`}
            style={{ left: `${last ? (active / last) * 100 : 0}%` }}
          />
        </div>
        <div className={`mt-2 flex justify-between text-[11px] tabular-nums ${t.muted}`}>
          {items.map((p, i) => (
            <span key={p.id} className={i === active ? t.text : ''}>
              {String(i + 1).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

// Browser-style preview of one project. Escape or the backdrop closes it.
const ProjectModal = ({ project, t, onClose }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!project) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  if (!project) return null;

  const meta = [project.status, project.year].filter(Boolean).join(' · ');

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm ${t.backdrop}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${t.panel} ${t.text}`}
      >
        <div className={`flex items-center gap-3 border-b px-4 py-2.5 ${t.line} ${t.bar}`}>
          <div className="flex gap-1.5" aria-hidden="true">
            <span className={`h-2.5 w-2.5 rounded-full opacity-30 ${t.thumb}`} />
            <span className={`h-2.5 w-2.5 rounded-full opacity-30 ${t.thumb}`} />
            <span className={`h-2.5 w-2.5 rounded-full opacity-30 ${t.thumb}`} />
          </div>
          <div className={`min-w-0 flex-1 truncate rounded-md px-3 py-1 text-xs ${t.soft} ${t.muted}`}>
            christian-portfolio / projects / {project.slug}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-8 w-8 items-center justify-center rounded-full ${t.soft}`}
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-8 p-6 sm:grid-cols-[1.15fr_1fr] sm:p-8">
          <div>
            {meta && <p className={`text-xs ${t.muted}`}>{meta}</p>}
            <h3 id="project-dialog-title" className="mt-2 text-xl font-semibold leading-snug">
              {project.title}
            </h3>
            <p className={`mt-3 text-sm leading-relaxed ${t.muted}`}>{project.summary}</p>

            {project.url ? (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-6 inline-flex rounded-full px-4 py-2 text-sm font-medium transition ${t.primary}`}
              >
                Open project
              </a>
            ) : (
              <p className={`mt-6 text-xs ${t.muted}`}>No public link yet.</p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold">{project.featuresLabel}</h4>
            <ul className={`mt-3 space-y-2 text-sm ${t.muted}`}>
              {project.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
                  {f}
                </li>
              ))}
            </ul>

            {project.stack.length > 0 && (
              <>
                <h4 className="mt-6 text-sm font-semibold">Built with</h4>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.stack.map((s) => (
                    <span key={s} className={`rounded-full border px-2.5 py-1 text-xs ${t.chip}`}>
                      {s}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Four steps in sequence, so numbering is justified here
const HowIWork = ({ t }) => (
  <section aria-labelledby="how-i-work" className={`border-t pt-12 ${t.line}`}>
    <h2 id="how-i-work" className="text-2xl font-semibold tracking-tight sm:text-3xl">
      How I work
    </h2>
    <p className={`mt-2 max-w-xl text-sm leading-relaxed ${t.muted}`}>
      Four steps from the first conversation to launch.
    </p>

    <ol className={`mt-8 grid overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-4 ${t.line}`}>
      {STEPS.map((s, i) => (
        <li
          key={s.title}
          className={`border-b p-6 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0 ${t.line}`}
        >
          <span className={`text-xs tabular-nums ${t.muted}`}>{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-6 text-base font-semibold">{s.title}</h3>
          <p className={`mt-2 text-sm leading-relaxed ${t.muted}`}>{s.text}</p>
        </li>
      ))}
    </ol>
  </section>
);

const Showcase = () => {
  const { darkMode } = useTheme();
  const t = tokens(darkMode);
  const [openProject, setOpenProject] = useState(null);
  const closeProject = useCallback(() => setOpenProject(null), []);

  return (
    <section id="projects" className={`mx-auto w-full max-w-6xl px-6 py-16 sm:py-24 ${t.text}`}>
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Selected projects</h2>
        <p className={`mt-2 text-sm leading-relaxed ${t.muted}`}>
          Use the arrow keys or drag the scrubber. Open the front card for details.
        </p>
      </div>

      <div className="mt-10">
        <Coverflow items={PROJECTS} t={t} onOpen={setOpenProject} enabled={!openProject} />
      </div>

      <div className="mt-20">
        <HowIWork t={t} />
      </div>

      <ProjectModal project={openProject} t={t} onClose={closeProject} />
    </section>
  );
};

export default Showcase;