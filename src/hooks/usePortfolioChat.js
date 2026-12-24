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
const LIMIT_KEY = 'portfolio_live_limit_until';
const LIVE_DAY_KEY = 'portfolio_live_day';
const LIVE_COUNT_KEY = 'portfolio_live_count';
// Old AI chat key from the localStorage version. Removed once on load.
const OLD_AI_KEY = 'portfolio_ai_messages';

// TEST: set back to 2 * 60 * 1000 after testing
const COOLDOWN_MS = 2 * 60 * 1000;
const LIVE_DAILY_MAX = 5;

const INITIAL_MESSAGES = [
  {
    id: 'intro',
    at: 0,
    role: 'assistant',
    text: "Hi! Ask me anything about Christian's projects, tech stack, or availability.",
  },
];

const QUICK_PROMPTS = ['Tech stack?', 'Recent projects', 'Open for work?'];

const manilaDay = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });

// Seconds until midnight in Manila
const secondsUntilManilaMidnight = () => {
  const DAY = 86400000;
  const MANILA = 8 * 3600000;
  const now = Date.now();
  const next = Math.floor((now + MANILA) / DAY + 1) * DAY - MANILA;
  return Math.ceil((next - now) / 1000);
};

// Live requests this browser has made today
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

// Gives up on a request that takes too long
const withTimeout = (promise, ms = 10000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);

// Resolves with the current user, or null. Does not sign in.
const waitForAuth = () =>
  new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });

// Signs in anonymously when there is no session yet
const ensureUser = async () => {
  const current = await waitForAuth();
  if (current) return current;
  const cred = await signInAnonymously(auth);
  return cred.user;
};

const formatWait = (sec) =>
  sec >= 3600 ? `${Math.ceil(sec / 3600)} oras` : `${Math.ceil(sec / 60)} minuto`;

const newId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const usePortfolioChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // One live chat per visitor. The document ID is the visitor's uid.
  const [chatId, setChatId] = useState(null);
  const [liveStatus, setLiveStatus] = useState(null); // 'requesting' | 'live' | null
  const [liveMessages, setLiveMessages] = useState([]);

  const [lastRequestAt, setLastRequestAt] = useState(
    () => Number(localStorage.getItem(COOLDOWN_KEY) || 0)
  );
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
  const waitUntil = Math.max(lastRequestAt + COOLDOWN_MS, limitUntil);
  const cooldownLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));
  const cooling = cooldownLeft > 0;

  // AI and live messages, merged in time order
  const messages = useMemo(() => {
    const ai = aiMessages.map((m) => ({ ...m, at: m.at ?? 0 }));
    const live = liveMessages.map((m) => ({
      id: m.id,
      role: m.role === 'visitor' ? 'user' : 'assistant',
      text: m.text,
      owner: m.role === 'owner',
      at: m.createdAt?.toMillis?.() ?? Date.now(),
    }));
    return [...ai, ...live].sort((a, b) => a.at - b.at);
  }, [aiMessages, liveMessages]);

  const pushAi = (msg) =>
    setAiMessages((prev) => [
      ...prev,
      { id: newId('ai'), at: Date.now(), role: 'assistant', ...msg },
    ]);

  // Restores the AI chat from the server. Does nothing before the visitor has a session.
  const loadHistory = async () => {
    try {
      const user = await waitForAuth();
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/chat/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setAiMessages(
        Array.isArray(data.messages) && data.messages.length > 0
          ? data.messages
          : INITIAL_MESSAGES
      );
    } catch (error) {
      console.error('[history] failed:', error);
    }
  };

  // Remove the old localStorage copy of the AI chat, then restore from the server
  useEffect(() => {
    localStorage.removeItem(OLD_AI_KEY);
    loadHistory();
  }, []);

  // Reload when a document is deleted, so answers that used it disappear
  useEffect(() => {
    let first = true;
    return onSnapshot(
      doc(db, 'settings', 'docs'),
      () => {
        if (first) {
          first = false;
          return;
        }
        loadHistory();
      },
      (error) => console.error('[docs] listener:', error)
    );
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Realtime: owner presence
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

  // Restores the live chat after a refresh, without creating a new anonymous account
  useEffect(() => {
    (async () => {
      try {
        const user = await withTimeout(waitForAuth());
        if (!user) return;
        const snap = await withTimeout(getDoc(doc(db, 'chats', user.uid)));
        if (snap.exists()) setChatId(user.uid);
      } catch (error) {
        if (error.code !== 'permission-denied') {
          console.error('[live] resume failed:', error);
        }
      }
    })();
  }, []);

  // Realtime: live chat status and messages
  useEffect(() => {
    if (!chatId) return;

    const unsubChat = onSnapshot(
      doc(db, 'chats', chatId),
      (snap) => {
        const data = snap.data();
        if (!data) {
          setLiveStatus(null);
          setLiveMessages([]);
          return;
        }
        setLiveStatus(data.status === 'ended' ? null : data.status);
      },
      (error) => console.error('[live] chat listener:', error)
    );

    const unsubMessages = onSnapshot(
      query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc')),
      (snap) => setLiveMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (error) => console.error('[live] messages listener:', error)
    );

    return () => {
      unsubChat();
      unsubMessages();
    };
  }, [chatId]);

  // Locks the request button for a number of seconds, saved in localStorage
  const lockFor = (sec) => {
    const until = Date.now() + sec * 1000;
    localStorage.setItem(LIMIT_KEY, String(until));
    setLimitUntil(until);
    setNow(Date.now());
  };

  const requestLive = async () => {
    if (liveMode !== 'ai' || isTyping || cooling || presence !== 'available') return;

    const preview = (
      [...aiMessages].reverse().find((m) => m.role === 'user')?.text ?? ''
    ).slice(0, 300);
    const requestId = String(Date.now());

    setLiveStatus('requesting');

    try {
      const user = await withTimeout(ensureUser());

      // Ask the backend first. It decides the limits and sends the email.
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
              waitSec > 3600 ? 'Bumalik bukas.' : `Subukan ulit sa loob ng ${formatWait(waitSec)}.`
            }`,
            error: true,
          });
        } else {
          pushAi({
            text: data.error || 'Naabot na ang limit. Subukan ulit mamaya.',
            error: true,
          });
        }
        return;
      }

      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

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

      setChatId(user.uid);

      const t = Date.now();
      localStorage.setItem(COOLDOWN_KEY, String(t));
      setLastRequestAt(t);
      setNow(t);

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

  // Returns to AI mode right away, even if the server is slow or fails.
  // This is Cancel while requesting, and End Live while live.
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

    // In live mode, the message goes to Christian, not to the AI
    if (liveMode === 'live') {
      await sendLive(trimmed);
      return;
    }

    // Shown right away. The server saves it, and the browser does not send any history.
    setAiMessages((prev) => [
      ...prev,
      { id: newId('user'), at: Date.now(), role: 'user', text: trimmed },
    ]);
    setIsTyping(true);

    try {
      // Creates the anonymous session on the first message
      const user = await ensureUser();
      const token = await user.getIdToken();

      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw Object.assign(new Error(data.error || `Server error ${res.status}`), {
          status: res.status,
        });
      }

            pushAi({ text: data.reply, form: data.form ?? null, sources: data.sources ?? [] });
    } catch (error) {
      console.error('Chat Error:', error);
      pushAi({
        text:
          error.status === 429
            ? error.message
            : 'May error sa chatbot. Subukan ulit mamaya.',
        error: true,
      });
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