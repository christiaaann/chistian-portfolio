import { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Trash2, User2Icon } from 'lucide-react';

import DocumentsPanel from '../components/DocumentsPanel';


const OWNER_EMAIL = 'christianheje001@gmail.com';

const STATUS_DOT = {
  requesting: 'bg-rose-400',
  live: 'bg-emerald-500',
  ended: 'bg-slate-400',
};

const VISITOR_THEMES = [
  {
    name: 'Amber Fox',
    bg: 'from-[#fde68a] to-[#fca5a5]',
    accent: '#9a3412',
    skin: '#fed7aa',
    hair: '#431407',
  },
  {
    name: 'Cobalt Owl',
    bg: 'from-[#bfdbfe] to-[#c7d2fe]',
    accent: '#1e3a8a',
    skin: '#fde68a',
    hair: '#172554',
  },
  {
    name: 'Mint Panda',
    bg: 'from-[#bbf7d0] to-[#99f6e4]',
    accent: '#065f46',
    skin: '#ffedd5',
    hair: '#064e3b',
  },
  {
    name: 'Velvet Lynx',
    bg: 'from-[#f5d0fe] to-[#fbcfe8]',
    accent: '#86198f',
    skin: '#fce7f3',
    hair: '#4a044e',
  },
  {
    name: 'Sky Falcon',
    bg: 'from-[#bae6fd] to-[#ddd6fe]',
    accent: '#1e40af',
    skin: '#e0f2fe',
    hair: '#1e1b4b',
  },
  {
    name: 'Coral Koala',
    bg: 'from-[#fed7aa] to-[#fecdd3]',
    accent: '#9f1239',
    skin: '#ffe4e6',
    hair: '#4c0519',
  },
];

const getVisitorProfile = (id = '') => {
  const hash = id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const theme = VISITOR_THEMES[hash % VISITOR_THEMES.length];
  const shortCode = id.slice(0, 4).toUpperCase();
  return {
    ...theme,
    displayName: `${theme.name} #${shortCode}`,
    handle: `@anon_${id.slice(0, 6).toLowerCase()}`,
  };
};

const VisitorAvatar = ({ id, size = 'md' }) => {
  const profile = getVisitorProfile(id);
  const sizeClass =
    size === 'lg'
      ? 'h-16 w-16 tt:h-12 tt:w-12'
      : size === 'sm'
      ? 'h-7 w-7'
      : 'h-10 w-10 tt:h-9 tt:w-9';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${profile.bg} ${sizeClass} shadow-inner`}
    >
      <svg
        viewBox="0 0 64 64"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 62C12 50.9543 20.9543 42 32 42C43.0457 42 52 50.9543 52 62"
          fill={profile.accent}
          fillOpacity="0.88"
        />
        <rect x="27" y="34" width="10" height="10" rx="5" fill={profile.skin} />
        <circle cx="32" cy="25" r="14" fill={profile.hair} />
        <circle cx="32" cy="26" r="11.5" fill={profile.skin} />
        <path
          d="M20.5 24C21.5 16.5 27.5 13 34 13.5C39.5 14 43 17.5 43.5 23.5C39.5 20.5 34.5 19.5 29 20.5C25 21.2 22.5 22.5 20.5 24Z"
          fill={profile.hair}
        />
        <rect
          x="22.5"
          y="23.5"
          width="8"
          height="5.5"
          rx="2.5"
          fill="#141736"
          fillOpacity="0.85"
        />
        <rect
          x="33.5"
          y="23.5"
          width="8"
          height="5.5"
          rx="2.5"
          fill="#141736"
          fillOpacity="0.85"
        />
        <line
          x1="30.5"
          y1="26"
          x2="33.5"
          y2="26"
          stroke="#141736"
          strokeWidth="1.5"
        />
        <path
          d="M29 32C30.5 33.3 33.5 33.3 35 32"
          stroke="#141736"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

const formatTime = (ts) => {
  const date = ts?.toDate?.();
  if (!date) return '';
  const day = date.toLocaleDateString('en-US', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
  });
  const time = date.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${day.toUpperCase()} ${time}`;
};

const formatFullDate = (ts) => {
  const date = ts?.toDate?.();
  return date
    ? date.toLocaleDateString('en-US', {
        timeZone: 'Asia/Manila',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : 'Today';
};

const formatTimeRange = (ts) => {
  const date = ts?.toDate?.();
  if (!date) return 'Just now';
  const start = date.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `Started at ${start}`;
};

// Bawat request ay may saripacingling key, kahit paulit-ulit ang iisang visitor
const requestKey = (c) => `${c.id}:${c.requestedAt?.toMillis?.() ?? 0}`;

const Admin = () => {
  const [user, setUser] = useState(undefined);
  const [chats, setChats] = useState([]);
  const [dot, setdots] = useState(false)
  const [selectedId, setSelectedId] = useState(
    () => new URLSearchParams(window.location.search).get('chat')
  );
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [search, setSearch] = useState('');
  const [activeNav, setActiveNav] = useState('all');
  const [error, setError] = useState('');
  const [presence, setPresence] = useState('available');
  const bottomRef = useRef(null);
  const seenRequestsRef = useRef(new Set());

  const isOwner = user?.email === OWNER_EMAIL;
  const selected = chats.find((c) => c.id === selectedId) ?? null;
  const selectedProfile = selected ? getVisitorProfile(selected.id) : null;
  const pendingCount = chats.filter((c) => c.status === 'requesting').length;
  const liveActive = chats.some(
  (c) => c.status === 'live' || c.status === 'requesting'
);
  const filteredChats = chats.filter((c) => {
    const profile = getVisitorProfile(c.id);
    const matchesNav = activeNav === 'all' || c.status === activeNav;
    const matchesSearch =
      !search.trim() ||
      (c.preview || '').toLowerCase().includes(search.toLowerCase()) ||
      profile.displayName.toLowerCase().includes(search.toLowerCase()) ||
      c.id.toLowerCase().includes(search.toLowerCase());
    return matchesNav && matchesSearch;
  });

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);

  // Status ng availability, realtime
  useEffect(() => {
    if (!isOwner) return;
    return onSnapshot(
      doc(db, 'settings', 'status'),
      (snap) => setPresence(snap.data()?.state ?? 'available'),
      (err) => setError(err.message)
    );
  }, [isOwner]);

  // Listahan ng chats, realtime. Kusang bubuksan ang bagong request.
  useEffect(() => {
    if (!isOwner) return;

    const q = query(
      collection(db, 'chats'),
      orderBy('requestedAt', 'desc'),
      limit(50)
    );

    let firstLoad = true;

    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setChats(list);

        // Unang load: markahan ang existing na request para hindi kusang buksan
        if (firstLoad) {
          firstLoad = false;
          list.forEach((c) => {
            if (c.status === 'requesting') {
              seenRequestsRef.current.add(requestKey(c));
            }
          });
          return;
        }

        const newRequest = list.find(
          (c) =>
            c.status === 'requesting' &&
            !seenRequestsRef.current.has(requestKey(c))
        );

        if (newRequest) {
          seenRequestsRef.current.add(requestKey(newRequest));
          setSelectedId(newRequest.id);
          setReply('');
          setError('');
          const url = new URL(window.location.href);
          url.searchParams.set('chat', newRequest.id);
          window.history.replaceState({}, '', url);
        }
      },
      (err) => setError(err.message)
    );
  }, [isOwner]);

  // Mensahe ng napiling chat
  useEffect(() => {
    if (!isOwner || !selectedId) {
      setMessages([]);
      return;
    }

    setMessages([]);
    const q = query(
      collection(db, 'chats', selectedId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    return onSnapshot(
      q,
      (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );
  }, [isOwner, selectedId]);

  // Bilang ng pending requests sa title ng tab
  useEffect(() => {
    document.title = pendingCount
      ? `(${pendingCount}) Live request | Admin`
      : 'Admin';
  }, [pendingCount]);

  // Scroll sa pinakabagong mensahe
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectChat = (id) => {
    const c = chats.find((x) => x.id === id);
    if (c) seenRequestsRef.current.add(requestKey(c));
    if (id === selectedId) return;

    setSelectedId(id);
    setReply('');
    setError('');
    const url = new URL(window.location.href);
    url.searchParams.set('chat', id);
    window.history.replaceState({}, '', url);
  };

  const closeChat = () => {
    setSelectedId(null);
    setMessages([]);
    setReply('');
    setError('');
    const url = new URL(window.location.href);
    url.searchParams.delete('chat');
    window.history.replaceState({}, '', url);
  };

    // Binubura ang chat at lahat ng mensahe nito. Hindi pinapayagan ang live chat.
  const deleteChat = async (id) => {
    const target = chats.find((c) => c.id === id);
    if (!target || target.status === 'live') return;
    if (!window.confirm('Burahin ang chat na ito at lahat ng mensahe?')) return;

    try {
      const msgs = await getDocs(collection(db, 'chats', id, 'messages'));
      const batch = writeBatch(db);
      msgs.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'chats', id));
      await batch.commit();
      if (selectedId === id) closeChat();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSignIn = async () => {
    setError('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setError(err.message);
    }
  };

  const setStatus = async (status) => {
    if (!selectedId) return;
    try {
      await updateDoc(doc(db, 'chats', selectedId), { status });
    } catch (err) {
      setError(err.message);
    }
  };


const changePresence = async (state) => {
  if (state !== 'available' && liveActive) {
    setError('Tapusin muna ang live chat bago mag-Busy o Offline.');
    return;
  }

  setPresence(state);
  try {
    await setDoc(
      doc(db, 'settings', 'status'),
      { state, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (err) {
    setError(err.message);
  }
};

  const sendReply = async (e) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !selectedId || selected?.status !== 'live') return;

    try {
      await addDoc(collection(db, 'chats', selectedId, 'messages'), {
        role: 'owner',
        text: text.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
      setReply('');
    } catch (err) {
      setError(err.message);
    }
  };

  if (user === undefined) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f3f5] text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  // Anonymous ang visitor session sa browser na ito, kaya hindi ito admin
  if (!user || user.isAnonymous) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f3f5] p-4 text-[#141736]">
        <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-[0_12px_36px_rgba(20,23,54,0.05)] tt:rounded-[22px] tt:p-6">
          <div className="mx-auto mb-4 flex items-center justify-center gap-2">
            <svg className="h-7 w-7 text-[#141736]" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="7" cy="6" r="2.2" />
              <circle cx="13" cy="5" r="2.2" />
              <circle cx="7" cy="12" r="2.2" />
              <circle cx="13" cy="11" r="2.2" />
              <circle cx="7" cy="18" r="2.2" />
            </svg>
            <span className="text-xl font-bold tracking-tight">Live Client Support</span>
          </div>
          <p className="text-sm text-slate-400 xx:text-xs">
            Sign in with Google to access live chat requests.
          </p>
          <button
            type="button"
            onClick={handleSignIn}
            className="mt-6 w-full rounded-full bg-[#cce2ff] py-3 text-sm font-semibold text-[#141736] transition hover:bg-[#b8d6ff] xx:py-2.5 xx:text-xs"
          >
            Sign in with Google
          </button>
          {error && <p className="mt-3 text-xs text-rose-500">{error}</p>}
        </div>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f3f5] p-4 text-[#141736]">
        <div className="rounded-[28px] bg-white p-8 text-center shadow-[0_12px_36px_rgba(20,23,54,0.05)] tt:p-6">
          <p className="text-sm text-slate-600 xx:text-xs">
            Signed in as <span className="font-semibold">{user.email}</span>, but you are not authorized as admin.
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="mt-5 rounded-full bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

    if (activeNav === 'docs') {
    return <DocumentsPanel onBack={() => setActiveNav('all')} />;
  }

const todayBadge = new Date().toLocaleDateString('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

  const navItems = [
    {
      key: 'all',
      label: 'Home',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"
        />
      ),
    },
    {
      key: 'requesting',
      label: 'Requests',
      plus: true,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 5h6v6H4V5zm10 0h6v6h-6V5zM4 15h6v6H4v-6zm10 0h6v6h-6v-6z"
        />
      ),
    },
    {
      key: 'live',
      label: 'Live Chats',
      plus: true,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      ),
    },
    {
      key: 'ended',
      label: 'Archive',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
        />
      ),
    },

        {
      key: 'docs',
      label: 'Documents',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      ),
    },
  ];

  return (
    <div className="min-h-screen p-6 text-[#141736] pp:p-3.5 tt:p-2.5 ss:p-2">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[235px_1fr] gap-5 pp:grid-cols-1 pp:gap-3.5 tt:gap-3">
        {/* LEFT SIDEBAR */}
        <aside className="flex flex-col justify-between rounded-[28px] bg-white px-5 py-7 shadow-[0_8px_30px_rgba(20,23,54,0.03)] pp:hidden">
          <div>
            <div className="mb-10 flex items-center gap-2.5 px-2">
              <svg className="h-7 w-7 text-[#141736]" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="6.5" cy="6.5" r="2.1" />
                <circle cx="12.5" cy="5.5" r="2.1" />
                <circle cx="6.5" cy="12" r="2.1" />
                <circle cx="12.5" cy="11" r="2.1" />
                <circle cx="6.5" cy="17.5" r="2.1" />
              </svg>
              <span className="font-bold tracking-tight text-[#141736]">
                Live Client Support
              </span>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const isActive = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveNav(item.key)}
                    className={`flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-sm transition ${
                      isActive
                        ? 'font-semibold text-[#141736]'
                        : 'font-medium text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <svg
                        className={`h-4 w-4 ${isActive ? 'text-[#141736]' : 'text-slate-400'}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        {item.icon}
                      </svg>
                      {item.label}
                    </span>
                    {item.plus && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f4f4f6] text-xs text-slate-500">
                        +
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-6">
            <div className="rounded-[24px] bg-gradient-to-b from-[#f8f9fb] to-[#f1f4f9] p-5 text-center">
              <p className="text-sm font-bold text-[#141736]">
                {pendingCount > 0 ? `${pendingCount} New Request 🔥` : 'Live Support 🔥'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {pendingCount > 0
                  ? 'Visitors are waiting in queue for a live response'
                  : 'All incoming chat requests are up to date'}
              </p>
              <button
                type="button"
                onClick={() => {
                  const next = chats.find((c) => c.status === 'requesting') || chats[0];
                  if (next) selectChat(next.id);
                }}
                className="mt-4 w-full rounded-full bg-[#cce2ff] py-2.5 text-xs font-semibold text-[#141736] transition hover:bg-[#b8d6ff]"
              >
                {pendingCount > 0 ? 'Next Chat' : 'View Queue'}
              </button>
            </div>

            <div className="space-y-3 px-2">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-400">
                <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px]">
                  i
                </span>
                Help &amp; information
              </div>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="flex w-full items-center gap-3 text-xs font-medium text-slate-400 transition hover:text-[#141736]"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12H3m0 0l4-4m-4 4l4 4m6-9h4a2 2 0 012 2v10a2 2 0 01-2 2h-4"
                  />
                </svg>
                Log out
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT WORKSPACE */}
        <div className="flex min-w-0 flex-col gap-5 pp:gap-3.5 tt:gap-3">
          {/* TOP FLOATING HEADER */}
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-white px-5 py-3.5 shadow-[0_8px_30px_rgba(20,23,54,0.03)] pp:px-4 pp:py-3 tt:gap-2.5 tt:rounded-[20px] tt:px-3.5 tt:py-2.5">
            <div className="flex items-center gap-5 pp:gap-3 tt:gap-2.5">
              <div className="hidden items-center gap-1.5 pp:flex">
                <svg className="h-6 w-6 text-[#141736] ss:h-5 ss:w-5" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="6.5" cy="6.5" r="2.1" />
                  <circle cx="12.5" cy="5.5" r="2.1" />
                  <circle cx="6.5" cy="12" r="2.1" />
                  <circle cx="12.5" cy="11" r="2.1" />
                  <circle cx="6.5" cy="17.5" r="2.1" />
                </svg>
                <span className="text-base font-bold tracking-tight text-[#141736] xx:hidden">
                  Live Client Support
                </span>
              </div>

              <div className="flex items-center gap-3 tt:gap-2">
                <div className="relative shrink-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt="Admin"
                      className="h-10 w-10 rounded-full object-cover tt:h-8 tt:w-8"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#cce2ff] text-sm font-bold text-[#141736] tt:h-8 tt:w-8 tt:text-xs">
                      {user.email?.[0]?.toUpperCase() || 'A'}
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold leading-tight text-[#141736] tt:max-w-[130px] tt:text-xs ss:max-w-[95px]">
                    {user.displayName || 'Admin Owner'}
                  </p>
                  <p className="text-xs text-slate-400 tt:text-[10px]">Support manager</p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#f5f5f7] px-3.5 py-2 text-xs font-semibold text-[#141736] tt:hidden">
                <svg
                  className="h-4 w-4 text-slate-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span>{todayBadge}</span>
              </div>
                
            <div className="flex items-center gap-1 rounded-full bg-[#f5f5f7] p-1">
              {[
                { key: 'available', label: 'Available', on: 'bg-green-500/80 text-white shadow-lg' },
                { key: 'busy', label: 'Busy', on: 'bg-amber-500 text-white' },
                { key: 'offline', label: 'Offline', on: 'bg-zinc-500 text-white' },
              ].map((s) => {
                const locked = s.key !== 'available' && liveActive;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => changePresence(s.key)}
                    disabled={locked}
                    title={locked ? 'May active na live chat' : undefined}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      presence === s.key ? s.on : 'text-slate-500 hover:text-[#141736]'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            </div>
            

            <div className="flex flex-1 items-center justify-end gap-2.5 tt:w-full tt:flex-none tt:justify-between">
              <div className="relative w-full max-w-xs tt:max-w-none tt:flex-1">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 tt:left-3 tt:h-3.5 tt:w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                  />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search visitor or message"
                  className="w-full rounded-full bg-[#f5f5f7] py-2.5 pl-10 pr-4 text-xs text-[#141736] placeholder-slate-400 outline-none transition focus:ring-2 focus:ring-[#cce2ff] tt:py-2 tt:pl-9"
                />
              </div>

              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-[#141736] tt:h-9 tt:w-9">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {pendingCount > 0 && (
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </div>

              <button
                type="button"
                onClick={() => signOut(auth)}
                title="Log out"
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3.5 text-xs font-semibold text-[#141736] pp:flex tt:h-9 tt:px-2.5"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12H3m0 0l4-4m-4 4l4 4m6-9h4a2 2 0 012 2v10a2 2 0 01-2 2h-4"
                  />
                </svg>
                <span className="xx:hidden">Log out</span>
              </button>
            </div>

            <div className="hidden w-full gap-1.5 overflow-x-auto pt-1 pp:flex">
              {navItems.map((item) => {
                const isActive = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveNav(item.key)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ss:px-2.5 ss:text-[11px] ${
                      isActive ? 'bg-[#cce2ff] text-[#141736]' : 'bg-[#f5f5f7] text-slate-500'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </header>

          {error && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-600">
              {error}
            </div>
          )}

          {/* MAIN TWO-COLUMN BODY */}
          <div className="grid flex-1 grid-cols-[1fr_345px] gap-5 pp:grid-cols-1 pp:gap-3.5 tt:gap-3">
            {/* CENTER CHAT CARD */}
            <section className="flex min-h-[620px] flex-col rounded-[28px] bg-white p-4 shadow-[0_8px_30px_rgba(20,23,54,0.03)] pp:min-h-[500px] tt:min-h-[450px] tt:rounded-[22px] tt:p-3 ss:p-2.5">
              {!selected ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-[22px] bg-[#fafafa] px-4 text-center">
                  <p className="text-sm font-medium text-slate-400 tt:text-xs">Wait for other...</p>
                </div>
              ) : (
                <>
                  {/* Profile card */}
                  <div className="relative flex  items-center rounded-[22px]  text-center tt:rounded-[18px] tt:px-4 tt:py-4 ss:py-3.5">
                    <button
                      type="button"
                      onClick={closeChat}
                      title="Close chat"
                      className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full text-xs text-slate-600 transition hover:bg-black/5 tt:right-2.5 tt:top-2.5"
                    >
                      ✕
                    </button>
                    
                    <div className='flex gap-2 items-center'>
                    <div className="relative w-fit">
                      <VisitorAvatar id={selected.id} size="" />
                      <span
                        className={`absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#ececed] tt:h-3 tt:w-3 ${
                          STATUS_DOT[selected.status] ?? 'bg-slate-400'
                        }`}
                      />
                    </div>
                     
                     <div className='flex flex-col'>
                    <h2 className="text-sm text-left font-semibold text-[#141736] tt:mt-2 tt:text-sm">
                      {selectedProfile?.displayName}
                    </h2>
                    <p className="text-[11px] text-slate-500 tt:text-[11px]">
                      {selectedProfile?.handle} · Anonymous Visito
                    </p>
                   </div>                      
                    </div>


                    <div className="mt-4 flex items-center justify-center gap-3 tt:mt-3 tt:gap-2">
                      {selected.status === 'requesting' && (
                        <button
                          type="button"
                          onClick={() => setStatus('live')}
                          title="Accept Chat"
                          className="flex items-center justify-center rounded-full bg-green-600 px-6 text-sm text-white shadow-sm transition hover:scale-105 tt:h-9"
                        >
                          Accept
                        </button>
                      )}

                      {selected.status !== 'ended' && (
                        <button
                          type="button"
                          onClick={() => setStatus('ended')}
                          title="End Chat"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-rose-500 shadow-sm transition hover:scale-105 tt:h-9 tt:w-9"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}

                      <span className="flex h-10 items-center px-3.5 text-xs font-semibold capitalize text-[#141736] tt:h-9 tt:px-3 tt:text-[11px]">
                        {selected.status}
                      </span>

                      {!selected.status !== 'live' && (
                        <button
                          type="button"
                          onClick={() => deleteChat(selected.id)}
                          title="Delete chat"
                          className=""
                        >
                        <Trash2 size={15}  />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="my-4 flex items-center gap-3 px-2 tt:my-3">
                    <div className="h-px flex-1 bg-slate-100" />
                    <span className="text-xs font-medium text-slate-400 tt:text-[11px]">Today</span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>

                  {/* Messages */}
                  <div className="max-h-[500px] flex-1 space-y-3 overflow-y-auto px-3 pb-2 tt:max-h-[280px] tt:px-1.5">
                    {messages.length === 0 && (
                      <p className="py-10 text-center text-xs text-slate-400">No messages yet.</p>
                    )}

                    {messages.map((m) => {
                      const isOwnerMsg = m.role === 'owner';
                      return (
                        <div
                          key={m.id}
                          className={`flex items-end gap-2 ${isOwnerMsg ? 'justify-end' : 'justify-start'}`}
                        >
                          {!isOwnerMsg && <VisitorAvatar id={selected.id} size="sm" />}

                          <div
                            className={`flex max-w-[78%] flex-col tt:max-w-[82%] ${
                              isOwnerMsg ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div
                              className={`whitespace-pre-line rounded-2xl px-4 py-2 text-sm leading-relaxed tt:px-3 tt:py-2.5 tt:text-xs ${
                                isOwnerMsg
                                  ? 'bg-[#e6effd] text-[#141736]'
                                  : 'bg-[#f5f5f7] text-[#141736]'
                              }`}
                            >
                              {m.text}
                            </div>

                            {m.createdAt && (
                              <span className="mt-1 px-1 text-[10px] text-slate-400">
                                {formatTime(m.createdAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={bottomRef} />
                  </div>

                  {/* Reply input */}
                  <form
                    onSubmit={sendReply}
                    className="mt-2 flex items-center gap-2.5 rounded-2xl bg-[#f5f5f7] px-4 py-2.5 tt:gap-2 tt:px-3 tt:py-2"
                  >
                    <input
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      disabled={selected.status !== 'live'}
                      placeholder={
                        selected.status === 'live' ? 'Write a message' : 'Accept chat first to reply'
                      }
                      className="min-w-0 flex-1 bg-transparent text-xs text-[#141736] placeholder-slate-400 outline-none disabled:cursor-not-allowed"
                    />
                    <button
                      type="submit"
                      disabled={selected.status !== 'live' || !reply.trim()}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#cce2ff] text-[#141736] transition hover:bg-[#b8d6ff] disabled:opacity-40"
                      title="Send"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </form>
                </>
              )}
            </section>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-5 pp:gap-3.5 tt:gap-3">
              {/* Queue */}
              <div className="rounded-[28px] bg-white p-6 shadow-[0_8px_30px_rgba(20,23,54,0.03)] pp:p-5 tt:rounded-[22px] tt:p-4 ss:p-3.5">
                <div className="mb-5 flex items-center justify-between tt:mb-3.5">
                  <h3 className="text-base font-bold text-[#141736] tt:text-sm">Queue</h3>
                  <span className="flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-semibold">
                    <User2Icon size={15} />
                    {filteredChats.length}
                  </span>
                </div>

                <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1 tt:space-y-2">
                  {filteredChats.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">No chats found.</p>
                  )}

                  {filteredChats.map((c) => {
                    const isSelected = c.id === selectedId;
                    const profile = getVisitorProfile(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectChat(c.id)}
                        className={`flex w-full select-none items-center justify-between gap-3 rounded-2xl p-2 text-left transition ${
                          isSelected ? 'bg-[#f4f7ff]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3 tt:gap-2.5">
                          <div className="relative shrink-0">
                            <VisitorAvatar id={c.id} size="md" />
                            <span
                              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                                STATUS_DOT[c.status] ?? 'bg-slate-400'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#141736] tt:text-xs">
                              {profile.displayName}
                            </p>
                            <p className="truncate text-xs text-slate-400 tt:text-[11px]">
                              {c.preview || 'No preview'}
                            </p>
                          </div>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-slate-600 tt:h-8 tt:w-8">
                          <svg
                            className="h-4 w-4 tt:h-3.5 tt:w-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Session */}
              <div className="rounded-[28px] bg-white p-6 shadow-[0_8px_30px_rgba(20,23,54,0.03)] pp:p-5 tt:rounded-[22px] tt:p-4 ss:p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  SESSION
                </span>
                <h3 className="mt-1 text-base font-bold text-[#141736] tt:text-sm">
                  Live chat onboarding
                </h3>
                <p className="mt-0.5 text-xs text-slate-400 tt:text-[11px]">
                  {selected && selectedProfile
                    ? `Active session with ${selectedProfile.displayName}`
                    : 'Select a chat to view session details'}
                </p>

                <div className="mt-4 space-y-2.5 tt:mt-3">
                  <div className="flex items-center justify-between rounded-2xl bg-[#f5f5f7] px-4 py-3 text-xs font-semibold text-[#141736] tt:px-3 tt:py-2.5">
                    <span className="flex items-center gap-3 tt:gap-2">
                      <svg
                        className="h-4 w-4 shrink-0 text-slate-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {selected ? formatTimeRange(selected.requestedAt) : 'No active time'}
                    </span>
                    <span className="text-slate-400">⋮</span>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-[#f5f5f7] px-4 py-3 text-xs font-semibold text-[#141736] tt:px-3 tt:py-2.5">
                    <span className="flex items-center gap-3 tt:gap-2">
                      <svg
                        className="h-4 w-4 shrink-0 text-slate-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      {selected ? formatFullDate(selected.requestedAt) : 'No date selected'}
                    </span>
                    <span className="text-slate-400">⋮</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 tt:mt-4">
                  <div>
                    <p className="text-xs font-bold text-[#141736]">Active Visitors</p>
                    <div className="mt-1.5 flex -space-x-2">
                      {chats.slice(0, 4).map((c) => (
                        <div key={c.id} className="rounded-full ring-2 ring-white">
                          <VisitorAvatar id={c.id} size="sm" />
                        </div>
                      ))}
                      {chats.length > 4 && (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#cce2ff] text-[10px] font-bold text-[#141736]">
                          +{chats.length - 4}
                        </div>
                      )}
                    </div>
                  </div>

                  {selected?.status === 'requesting' && (
                    <button
                      type="button"
                      onClick={() => setStatus('live')}
                      className="flex items-center gap-2 text-xs font-bold text-[#141736]"
                    >
                      <span>Accept chat</span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#cce2ff]">
                        ➤
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;