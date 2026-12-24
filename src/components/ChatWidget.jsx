import React, { useState, useRef, useEffect } from 'react';
import { Send,FileText, Users, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { usePortfolioChat } from '../hooks/usePortfolioChat';
import BlobAnimation from './BlobAnimation';
import DynamicForm from './DynamicForm';
import { HumanAvatar } from './LiveChat';
import profileImg from '../assets/profile.png';

const MAX_CHARS = 2000;
const MAX_TEXTAREA_HEIGHT = 120;
const FACEBOOK_URL = 'https://www.facebook.com/christian.212472';
const INQUIRY_TEXT = 'I would like to inquire about a project.';

const formatCleanMessage = (text) => {
  const cleaned = text
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$2')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '• ');

  const parts = cleaned.split(
    /(https?:\/\/[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g
  );

  return parts.map((part, index) => {
    if (/^https?:\/\/(www\.)?(facebook\.com|m\.me)\//i.test(part)) {
      const cleanUrl = part.replace(/[.,!?)]+$/, '');

      return (
        <a
          key={index}
          href={cleanUrl || FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#1877F2] px-3.5 py-2.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#166FE5] active:scale-[0.99] no-underline"
        >
          <span className="flex items-center gap-2">
            <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
            </svg>
            <span>Connect on Facebook</span>
          </span>
          <svg
            className="h-3.5 w-3.5 shrink-0 opacity-85"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>
      );
    }

    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium underline hover:opacity-80"
        >
          {part}
        </a>
      );
    }

    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a key={index} href={`mailto:${part}`} className="break-all font-medium underline hover:opacity-80">
          {part}
        </a>
      );
    }

    return part;
  });
};

// Formats seconds as m:ss
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Blob avatar for AI replies. Scales the 360px animation down to `size`.
const BlobAvatar = ({ mode, size = 28 }) => {
  const ref = useRef(null);

  const post = () =>
    ref.current?.contentWindow?.postMessage(
      { type: 'mode', value: mode },
      window.location.origin
    );

  useEffect(() => {
    post();
  }, [mode]);

  return (
    <div className="shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size }}>
      <div
        style={{
          width: 360,
          height: 360,
          transform: `scale(${size / 360})`,
          transformOrigin: 'top left',
        }}
      >
        <BlobAnimation ref={ref} onLoad={post} />
      </div>
    </div>
  );
};

const ChatWidget = () => {
  const { darkMode, playBubbleSound } = useTheme();

  const {
    isOpen,
    setIsOpen,
    messages,
    input,
    setInput,
    isTyping,
    sendMessage,
    quickPrompts,
    messagesEndRef,
    liveMode,
    requestLive,
    endLive,
    cooldownLeft,
    presence,
  } = usePortfolioChat();

  const [userTyping, setUserTyping] = useState(false);

  const textareaRef = useRef(null);
  const onTimer = useRef(null);
  const offTimer = useRef(null);

  const hasUserMessage = messages.some((m) => m.role === 'user');
  const showEmpty = liveMode === 'ai' && !hasUserMessage;
  const cooling = cooldownLeft > 0;

  const mode = isTyping ? 'thinking' : userTyping ? 'typing' : 'idle';
  const lastAiId = [...messages].reverse().find((m) => m.role !== 'user')?.id;

  const sourceChip = `inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium ${
    darkMode
      ? 'border-teal-400/20 bg-teal-400/10 text-teal-300'
      : 'bg-zinc-200'
  }`;

  const t = darkMode
    ? {
        panel: 'border-white/10 bg-zinc-950 text-zinc-100 shadow-[0_24px_60px_rgba(0,0,0,0.6)]',
        muted: 'text-zinc-400',
        outline: 'border-white/15 text-zinc-200 hover:bg-white/10',
        input: 'border-white/15 bg-zinc-900 focus-within:border-white/30',
        bubbleAi: 'bg-zinc-800 text-zinc-100',
        bubbleUser: 'bg-zinc-100 text-zinc-900',
        send: 'bg-zinc-100 text-zinc-900 hover:bg-white',
        noticeLive: 'bg-emerald-500/10 text-emerald-300',
        noticeWait: 'bg-amber-500/10 text-amber-300',
        pill: 'border-white/15 bg-zinc-900/90 text-zinc-100 hover:bg-zinc-800',
      }
    : {
        panel: 'border-zinc-200 bg-white text-zinc-900 shadow-[0_24px_60px_rgba(0,0,0,0.12)]',
        muted: 'text-zinc-500',
        outline: 'border-zinc-300 text-zinc-700 hover:bg-zinc-100',
        input: 'border-zinc-300 bg-white focus-within:border-zinc-400',
        bubbleAi: 'bg-zinc-100 text-zinc-800',
        bubbleUser: 'bg-blue-500 text-white',
        send: 'bg-zinc-900 text-white hover:bg-zinc-700',
        noticeLive: 'bg-emerald-50 text-emerald-700',
        noticeWait: 'text-amber-700',
        pill: 'border-black/10 bg-white/90 text-zinc-800 hover:bg-white',
      };

  // Header status: avatar dot and subtitle
  const dotClass =
    liveMode === 'live'
      ? 'bg-emerald-500'
      : liveMode === 'requesting'
      ? 'bg-amber-500'
      : presence === 'busy'
      ? 'bg-amber-500'
      : presence === 'offline'
      ? 'bg-zinc-400'
      : 'bg-emerald-500';

  const subtitle =
    liveMode === 'live'
      ? 'Live with Christian'
      : liveMode === 'requesting'
      ? 'Requesting live chat...'
      : presence === 'busy'
      ? 'Busy right now'
      : presence === 'offline'
      ? 'Offline right now'
      : 'Full-stack developer';

  // Notice shown above the messages when the status changes
  let notice = null;
  if (liveMode === 'live') {
    notice = { text: 'You are now chatting directly with Christian.', tone: t.noticeLive };
  } else if (liveMode === 'requesting') {
    notice = { text: 'Request sent. Waiting for Christian to join...', tone: t.noticeWait };
  } else if (presence === 'busy') {
    notice = { text: 'Busy right now. You can still ask me questions here.', tone: t.noticeWait };
  } else if (presence === 'offline') {
    notice = { text: 'Offline right now. You can still ask me questions here.', tone: t.noticeWait };
  }

  // Header action: live chat, cancel, or end live
  let liveAction = null;
  if (liveMode === 'ai') {
    const blocked = presence !== 'available';
    const label = blocked
      ? presence === 'busy'
        ? 'Busy'
        : 'Offline'
      : cooling
      ? cooldownLeft > 3600
        ? 'Try tomorrow'
        : `Wait ${formatTime(cooldownLeft)}`
      : 'Try on Live chat';

    liveAction = (
      <button
        type="button"
        onClick={requestLive}
        disabled={blocked || cooling}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tabular-nums transition disabled:cursor-not-allowed disabled:opacity-50 ${t.outline}`}
      >
      
        {label}
      </button>
    );
  } else {
    const label = liveMode === 'requesting' ? 'Cancel' : 'End live';
    liveAction = (
      <button
        type="button"
        onClick={endLive}
        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
          liveMode === 'live'
            ? darkMode
              ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
              : 'border-red-200 text-red-600 hover:bg-red-50'
            : t.outline
        }`}
      >
        {label}
      </button>
    );
  }

  const chipClass = `rounded-full border px-3.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${t.outline}`;

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;

    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
    el.style.overflowY = el.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden';
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [input, isOpen]);

  // Typing detection for the avatar animation
  useEffect(() => {
    clearTimeout(offTimer.current);

    if (!input) {
      clearTimeout(onTimer.current);
      onTimer.current = null;
      setUserTyping(false);
      return;
    }

    if (!onTimer.current) {
      onTimer.current = setTimeout(() => {
        setUserTyping(true);
        onTimer.current = null;
      }, 300);
    }

    offTimer.current = setTimeout(() => {
      clearTimeout(onTimer.current);
      onTimer.current = null;
      setUserTyping(false);
    }, 1200);

    return () => clearTimeout(offTimer.current);
  }, [input]);

  useEffect(() => {
    return () => {
      clearTimeout(onTimer.current);
      clearTimeout(offTimer.current);
    };
  }, []);

    // On phones the chat covers the whole screen, so the page behind must not scroll
  useEffect(() => {
    const phone = window.matchMedia('(min-width: 312px) and (max-width: 558px)');
    if (!isOpen || !phone.matches) return;

    const { overflow: bodyOverflow } = document.body.style;
    const { overflow: htmlOverflow } = document.documentElement.style;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = htmlOverflow;
    };
  }, [isOpen]);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);

    if (playBubbleSound) {
      playBubbleSound(0);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!input.trim() || isTyping || liveMode === 'requesting') return;

    sendMessage();

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.overflowY = 'hidden';
      }
    });
  };

  const handleInputChange = (e) => {
    setInput(e.target.value.slice(0, MAX_CHARS));
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end">
      {/* Chat panel */}
      <div
        className={`flex w-[380px] origin-bottom-right flex-col overflow-hidden rounded-[32px] border transition-all duration-300 ease-out sm:w-[390px] ${t.panel} ${
          isOpen
            ? 'mb-3 h-[600px] max-h-[calc(100dvh-7rem)] scale-100 translate-y-0 opacity-100 pointer-events-auto tt:fixed tt:inset-0 tt:z-50 tt:m-0 tt:h-dvh tt:max-h-none tt:w-screen tt:rounded-none tt:border-0'
            : 'mb-0 h-0 scale-95 translate-y-3 opacity-0 pointer-events-none tt:hidden'
        }`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0">
              <img src={profileImg} alt="Christian" className="h-10 w-10 rounded-full object-cover" />
              <span
                className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ${dotClass} ${
                  darkMode ? 'ring-zinc-950' : 'ring-white'
                }`}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Christian Heje</p>
              <p className={`truncate text-xs ${t.muted}`}>{subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {liveAction}
            <button
              type="button"
              onClick={toggleChat}
              aria-label="Close chat"
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${t.outline}`}
            >
              <X size={15} />
            </button>
          </div>
        </header>

        {notice && (
          <div className={`mx-5 mb-2 rounded-xl px-3 py-2 text-center text-[11px] ${notice.tone}`}>
            {notice.text}
          </div>
        )}

        {/* Messages or empty state */}
     <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-3 text-[13.5px] leading-relaxed">
          {showEmpty ? (
            <div className="flex flex-1 flex-col justify-center">
              <svg
                className="mb-6 h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              >
                <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
              </svg>
              <h2 className="text-2xl font-medium leading-snug">
                I can help you learn about my work.
              </h2>
              <p className={`mt-3 text-xs leading-relaxed ${t.muted}`}>
                Ask about projects, tech stack, services, or availability.
              </p>
              <p className={`mt-1 text-xs leading-relaxed ${t.muted}`}>
                Or request a live chat to talk with me directly.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';

                return (
                  <React.Fragment key={msg.id}>
                    <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                      {!isUser &&
                        (msg.owner ? (
                          <HumanAvatar />
                        ) : (
                          <BlobAvatar mode={msg.id === lastAiId ? mode : 'idle'} size={28} />
                        ))}

                       <div
                        className={`whitespace-pre-line break-words rounded-2xl px-4 py-2.5 text-left ${
                          isUser
                            ? `max-w-[88%] rounded-br-md ${t.bubbleUser}`
                            : `max-w-[80%] rounded-bl-md ${t.bubbleAi}`
                        }`}
                      > 
                        {formatCleanMessage(msg.text)}

                        {!isUser && msg.sources?.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1.5 whitespace-normal">
                            {msg.sources.map((s) => (
                              
                              <span key={`${s.docId}-${s.page}`} className={sourceChip}>
                                 Source:
                                {/* <FileText size={13} className="shrink-0" /> */}
                                <span className="truncate">{`${s.title}.pdf · p.${s.page}`}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>


                    {msg.form && (
                      <div className="pl-10">
                        <DynamicForm
                          form={msg.form}
                          darkMode={darkMode}
                          onSubmit={(text) => sendMessage(text)}
                        />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {isTyping && (
                <div className="flex items-end gap-2">
                  <BlobAvatar mode="thinking" size={28} />
                  <div
                    role="status"
                    aria-label="Typing"
                    className={`flex items-center gap-1 rounded-2xl rounded-bl-md px-4 py-3 ${t.bubbleAi}`}
                  >
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-current"
                        style={{ animationDelay: `${dot * 150}ms` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion chips */}
        {liveMode === 'ai' && (
          <div className="flex flex-wrap justify-center gap-2 px-5 pb-3 pt-2">
            {!hasUserMessage &&
              quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  disabled={isTyping}
                  className={chipClass}
                >
                  {prompt}
                </button>
              ))}
            <button
              type="button"
              onClick={() => sendMessage(INQUIRY_TEXT)}
              disabled={isTyping}
              className={chipClass}
            >
              Inquire about a project
            </button>
          </div>
        )}

        {/* Composer */}
        <div className="px-4 pb-1">
          <form
            onSubmit={handleSubmit}
            className={`flex items-end gap-2 rounded-[26px] border px-4 py-2 transition-colors ${t.input}`}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleInputChange}
              placeholder={
                liveMode === 'live'
                  ? 'Message Christian directly...'
                  : 'Ask about projects, stack, or services...'
              }
              className={`min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-base leading-snug outline-none ${
                darkMode
                  ? 'text-zinc-100 placeholder:text-zinc-500'
                  : 'text-zinc-900 placeholder:text-zinc-400'
              }`}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || isTyping || liveMode === 'requesting'}
              className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-30 ${t.send}`}
            >
              <Send size={15} />
            </button>
          </form>
        </div>

        <p className={`pb-3 pt-1.5 text-center text-[10px] ${t.muted}`}>
          {input.length > 0 ? ` · ${input.length}/${MAX_CHARS}` : ''}
        </p>
      </div>

      {/* Launcher pill */}
      <button
        type="button"
        onClick={toggleChat}
        aria-label="Toggle AI chat"
        className={`group inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-3 text-xs font-medium shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all duration-300 ${t.pill} ${
          isOpen ? 'tt:hidden' : ''
        }`}
      >
        <svg
          className="h-4 w-4 transition-transform duration-300 group-hover:scale-110"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>{isOpen ? 'Close' : 'Ask Me'}</span>
      </button>
    </div>
  );
};

export default ChatWidget;