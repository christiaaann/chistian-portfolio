import { useState, useRef, useEffect, useMemo } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const COOLDOWN_KEY = 'portfolio_last_live_request';

const COOLDOWN_MS = 2 * 60 * 1000;

const LIMIT_KEY = 'portfolio_live_limit_until';
const LIVE_DAY_KEY = 'portfolio_live_day';
const LIVE_COUNT_KEY = 'portfolio_live_count';
const LIVE_DAILY_MAX = 5;

const manilaDay = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });


const secondsUntilManilaMidnight = () => {
  const DAY = 86400000;
  const MANILA = 8 * 3600000;
  const now = Date.now();
  const next = Math.floor((now + MANILA) / DAY + 1) * DAY - MANILA;
  return Math.ceil((next - now) / 1000);
};

// Ilang live request na ang nagawa ng browser na ito ngayong araw
const getTodayCount = () =>
  localStorage.getItem(LIVE_DAY_KEY) === manilaDay()
    ? Number(localStorage.getItem(LIVE_COUNT_KEY) || 0)
    : 0;

const bumpTodayCount = () => {
  const next = getTodayCount() + 1;
  localStorage.setItem(LIVE_DAY_KEY, manilaDay());
  localStorage.setItem(LIVE_COUNT_KEY, String(next));
  return next;
};

const INITIAL_MESSAGES = [
  {
    id: 1,
    role: 'assistant',
    text: "Hi! Ask me anything about Christian's projects, tech stack, or availability.",
  },
];


const AI_KEY = 'portfolio_ai_messages';

const loadAiMessages = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(AI_KEY));
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_MESSAGES;
    // Tinatanggal ang form para hindi maulit ang lumang form pagkatapos mag-refresh
    return saved.map((m) => ({ ...m, form: null }));
  } catch {
    return INITIAL_MESSAGES;
  }
};

const QUICK_PROMPTS = ['Tech stack?', 'Recent projects', 'Open for work?'];

// Kapag hindi sumagot sa loob ng oras, magpapakita ng error
const withTimeout = (promise, ms = 10000) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), ms)
    ),
  ]);

// Nagbabalik ng kasalukuyang user, o null. Hindi nag-s-sign in.
const waitForAuth = () =>
  new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });

// Mag-sign in ng anonymous kung wala pa
const ensureUser = async () => {
  const current = await waitForAuth();
  if (current) return current;
  const cred = await signInAnonymously(auth);
  return cred.user;
};

// Ginagawang "10 minuto" o "3 oras" ang segundo
const formatWait = (sec) =>
  sec >= 3600
    ? `${Math.ceil(sec / 3600)} oras`
    : `${Math.ceil(sec / 60)} minuto`;

export const usePortfolioChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState(loadAiMessages);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Isang usapan kada visitor. Ang document ID ay ang uid niya.
  const [chatId, setChatId] = useState(null);
  const [liveStatus, setLiveStatus] = useState(null); // 'requesting' | 'live' | null
  const [liveMessages, setLiveMessages] = useState([]);

  // Cooldown ng visitor, naka-save sa localStorage
  const [lastRequestAt, setLastRequestAt] = useState(
    () => Number(localStorage.getItem(COOLDOWN_KEY) || 0)
  );
  // Limit galing sa backend (429), naka-save din sa localStorage
const [limitUntil, setLimitUntil] = useState(() => {
  const saved = Number(localStorage.getItem(LIMIT_KEY) || 0);
  if (getTodayCount() >= LIVE_DAILY_MAX) {
    return Math.max(saved, Date.now() + secondsUntilManilaMidnight() * 1000);
  }
  return saved;
});

  const [now, setNow] = useState(() => Date.now());
  const [presence, setPresence] = useState('available');

  const messagesEndRef = useRef(null);

  const liveMode = liveStatus ?? 'ai';

  // Mas mahaba sa dalawa ang susundan: cooldown ng visitor o limit galing sa backend
  const waitUntil = Math.max(lastRequestAt + COOLDOWN_MS, limitUntil);
  const cooldownLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));
  const cooling = cooldownLeft > 0;

  // Realtime: status ng owner. Kahit sino ay puwedeng magbasa.
  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'status'),
      (snap) => setPresence(snap.data()?.state ?? 'available'),
      (error) => console.error('[presence] listener:', error)
    );
  }, []);

  useEffect(() => {
    if (!cooling) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [cooling]);


  useEffect(() => {
  localStorage.setItem(AI_KEY, JSON.stringify(aiMessages.slice(-40)));
}, [aiMessages]);

  // Pinagsasama ang AI at live na mensahe, ayon sa oras
  const messages = useMemo(() => {
    const ai = aiMessages.map((m) => ({
      ...m,
      at: typeof m.id === 'number' ? m.id : 0,
    }));
    const live = liveMessages.map((m) => ({
      id: m.id,
      role: m.role === 'visitor' ? 'user' : 'assistant',
      text: m.text,
      owner: m.role === 'owner',
      at: m.createdAt?.toMillis?.() ?? Date.now(),
    }));
    return [...ai, ...live].sort((a, b) => a.at - b.at);
  }, [aiMessages, liveMessages]);

  // Idinadagdag ang AI message, may natatanging ID
  const pushAi = (msg) =>
    setAiMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), role: 'assistant', ...msg },
    ]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Ibalik ang usapan kung may chat na ang visitor na ito.
  // Hindi nag-s-sign in dito, kaya walang bagong anonymous account sa bawat bisita.
  useEffect(() => {
    (async () => {
      try {
        const user = await withTimeout(waitForAuth());
        if (!user) return;
        const snap = await withTimeout(getDoc(doc(db, 'chats', user.uid)));
        if (snap.exists()) setChatId(user.uid);
      } catch (error) {
        // Normal ang permission-denied kung wala pang chat ang visitor
        if (error.code !== 'permission-denied') {
          console.error('[live] resume failed:', error);
        }
      }
    })();
  }, []);

  // Realtime: status at mensahe ng usapan
  useEffect(() => {
    if (!chatId) return;

    const unsubChat = onSnapshot(
      doc(db, 'chats', chatId),
      (snap) => {
        const data = snap.data();
        if (!data) {
          // Binura ng admin, bumalik sa AI mode
          setLiveStatus(null);
          setLiveMessages([]);
          return;
        }
        setLiveStatus(data.status === 'ended' ? null : data.status);
      },
      (error) => console.error('[live] chat listener:', error)
    );

    const unsubMessages = onSnapshot(
      query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('createdAt', 'asc')
      ),
      (snap) =>
        setLiveMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (error) => console.error('[live] messages listener:', error)
    );

    return () => {
      unsubChat();
      unsubMessages();
    };
  }, [chatId]);

  // I-lock ang button ng ilang segundo, naka-save sa localStorage
  const lockFor = (sec) => {
    const until = Date.now() + sec * 1000;
    localStorage.setItem(LIMIT_KEY, String(until));
    setLimitUntil(until);
    setNow(Date.now());
  };

  const requestLive = async () => {
if (liveMode !== 'ai' || isTyping || cooling || presence !== 'available') return;
  console.log('[live] request clicked');

  const preview = (
    [...aiMessages].reverse().find((m) => m.role === 'user')?.text ?? ''
  ).slice(0, 300);
  const requestId = String(Date.now());

  setLiveStatus('requesting');

  try {
    const user = await withTimeout(ensureUser());
    console.log('[live] signed in:', user.uid);

    // Tatanungin muna ang backend, dahil doon ang bilang at pagitan.
    // 60 segundo ang timeout dahil maaaring matagalan ang paggising ng Render.
    const res = await withTimeout(
      fetch(`${API_URL}/api/live-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId: user.uid, requestId, preview }),
      }),
      60000
    );
    const data = await res.json().catch(() => ({}));

   if (res.status === 429) {
  setLiveStatus(null);

  if (data.scope === 'visitor') {

    const waitSec = data.retryAfter ?? 60;
    lockFor(waitSec);
    pushAi({
      text: `${data.error} ${
        waitSec > 3600
          ? 'Bumalik bukas.'
          : `Subukan ulit sa loob ng ${formatWait(waitSec)}.`
      }`,
      error: true,
    });
  } else {
    // Limit ng network: hindi naka-lock ang browser, puwedeng subukan ulit
    pushAi({
      text: data.error || 'Naabot na ang limit. Subukan ulit mamaya.',
      error: true,
    });
  }
  return;
}

    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    // Pumayag ang backend, saka lang isusulat ang request
    await withTimeout(
      setDoc(
        doc(db, 'chats', user.uid),
        {
          visitorUid: user.uid,
          status: 'requesting',
          preview,
          requestedAt: serverTimestamp(),
        },
        { merge: true }
      )
    );
    console.log('[live] request saved');

    setChatId(user.uid);

    // 2 minutong pagitan sa browser ng visitor
    const t = Date.now();
    localStorage.setItem(COOLDOWN_KEY, String(t));
    setLastRequestAt(t);
    setNow(t);

    // Ito na ang ikalimang request: naka-lock hanggang bukas
    if (bumpTodayCount() >= LIVE_DAILY_MAX) {
    lockFor(secondsUntilManilaMidnight());
  }
  } catch (error) {
    console.error('[live] failed:', error.code || error.message);
    setLiveStatus(null);
    pushAi({
      text: `Hindi ko maipadala ang request. (${error.code || error.message})`,
      error: true,
    });
  }
};

  // Bumalik agad sa AI, kahit mabagal o pumalya ang server.
  // Ito ang Cancel habang requesting, at End Live habang live.
  const endLive = async () => {
    const id = chatId;
    setLiveStatus(null);
    if (!id) return;

    try {
      await withTimeout(updateDoc(doc(db, 'chats', id), { status: 'ended' }));
    } catch (error) {
      console.error('[live] end failed:', error);
    }
  };

  const sendLive = async (text) => {
    if (!chatId) return;
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        role: 'visitor',
        text: text.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('[live] send failed:', error);
    }
  };

  const sendMessage = async (textOverride) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isTyping || liveMode === 'requesting') return;

    if (!textOverride) setInput('');

    // Kapag live na, sa owner mapupunta ang mensahe, hindi sa AI
    if (liveMode === 'live') {
      await sendLive(trimmed);
      return;
    }

    const userMsg = { id: Date.now(), role: 'user', text: trimmed };
    const updatedMessages = [...aiMessages, userMsg];

    setAiMessages(updatedMessages);
    setIsTyping(true);

    // Walang error messages sa history, para hindi malito ang AI
    const history = updatedMessages
      .filter((m) => !m.error)
      .map(({ role, text }) => ({ role, text }));

    try {
     const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;

      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ messages: history }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw Object.assign(new Error(data?.error || 'Request failed'), {
          status: res.status,
        });
      }

      pushAi({ text: data.reply, form: data.form ?? null });
    } catch (error) {
      console.error('Chat Error:', error);
      const text =
        error.status === 429
          ? error.message
          : 'May error sa chatbot. Subukan ulit mamaya.';
      pushAi({ text, error: true });
    } finally {
      setIsTyping(false);
    }
  };

  return {
    isOpen,
    setIsOpen,
    messages,
    input,
    setInput,
    isTyping,
    sendMessage,
    liveMode,
    requestLive,
    endLive,
    cooldownLeft,
    presence,
    aiCount: aiMessages.length,
    quickPrompts: QUICK_PROMPTS,
    messagesEndRef,
  };
};