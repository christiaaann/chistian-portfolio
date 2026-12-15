
import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { usePortfolioChat } from '../hooks/usePortfolioChat';
import BlobAnimation from './BlobAnimation';
import DynamicForm from './DynamicForm';

const MAX_CHARS = 2000;
const MAX_TEXTAREA_HEIGHT = 128;
const FACEBOOK_URL = 'https://www.facebook.com/christian.212472';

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
          className="mt-2.5 flex items-center justify-between gap-2.5 rounded-xl bg-[#1877F2] px-3.5 py-2.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#166FE5] active:scale-[0.99] no-underline"
        >
          <span className="flex items-center gap-2">
            <svg
              className="h-4 w-4 shrink-0 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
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
          className="underline font-medium break-all hover:opacity-80"
        >
          {part}
        </a>
      );
    }

    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a
          key={index}
          href={`mailto:${part}`}
          className="underline font-medium break-all hover:opacity-80"
        >
          {part}
        </a>
      );
    }

    return part;
  });
};

// Blob Avatar
const BlobAvatar = ({ mode }) => {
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
    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full">
      <div
        style={{
          width: 360,
          height: 360,
          transform: 'scale(0.1333)',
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
  } = usePortfolioChat();

  const [showEmojiRow, setShowEmojiRow] = useState(false);
  const [userTyping, setUserTyping] = useState(false);

  const textareaRef = useRef(null);
  const onTimer = useRef(null);
  const offTimer = useRef(null);

  const mode = isTyping
    ? 'thinking'
    : userTyping
    ? 'typing'
    : 'idle';

  const lastAiId = [...messages]
    .reverse()
    .find((m) => m.role !== 'user')?.id;

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;

    el.style.height = 'auto';
    el.style.height = `${Math.min(
      el.scrollHeight,
      MAX_TEXTAREA_HEIGHT
    )}px`;

    el.style.overflowY =
      el.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden';
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [input, isOpen]);

  // User typing detection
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

  // Cleanup timers
  useEffect(() => {
    return () => {
      clearTimeout(onTimer.current);
      clearTimeout(offTimer.current);
    };
  }, []);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);

    if (playBubbleSound) {
      playBubbleSound(0);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!input.trim() || isTyping) return;

    sendMessage();
    setShowEmojiRow(false);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.overflowY = 'hidden';
      }
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      return;
    }
  };

  const handleAddEmoji = (emoji) => {
    setInput((prev) => (prev + emoji).slice(0, MAX_CHARS));

    setShowEmojiRow(false);

    requestAnimationFrame(adjustTextareaHeight);
  };

  const handleInputChange = (e) => {
    setInput(e.target.value.slice(0, MAX_CHARS));
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">

      {/* Main Chat Panel */}
      <div
        className={`mb-3 w-[350px] sm:w-[390px] origin-bottom-right rounded-3xl backdrop-blur-xl transition-all duration-300 ease-out overflow-hidden ${
          darkMode
            ? 'bg-zinc-900/95 border border-white/10 text-zinc-100 shadow-[0_20px_50px_rgba(0,0,0,0.65)]'
            : 'bg-white/95 border border-black/10 text-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.1)]'
        } ${
          isOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 translate-y-3 pointer-events-none h-0 mb-0'
        }`}
      >

        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            darkMode ? 'border-white/10' : 'border-zinc-200/70'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>
        </div>

        {/* Messages Area */}
        <div className="h-64 overflow-y-auto px-2 py-4 space-y-3 text-[13px] leading-relaxed">

          {messages.map((msg) => {
            const isUser = msg.role === 'user';

            return (
              <React.Fragment key={msg.id}>
                <div
                  className={`flex items-start gap-2 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isUser && (
                    <BlobAvatar
                      mode={msg.id === lastAiId ? mode : 'idle'}
                    />
                  )}

                  <div
                    className={`min-w-0 max-w-[82%] rounded-2xl px-4 py-2.5 text-left break-words ${
                      isUser
                        ? 'bg-zinc-100 text-zinc-900'
                        : darkMode
                        ? 'bg-zinc-800/90 text-zinc-200 border border-white/5'
                        : 'bg-zinc-100 text-zinc-800'
                    }`}
                  >
                    <span className="whitespace-pre-line">
                      {formatCleanMessage(msg.text)}
                    </span>
                  </div>
                </div>

                {msg.form && (
                  <div className="pl-14 pr-1">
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

          {/* AI Three-Dot Typing Indicator */}
          {isTyping && (
            <div className="flex items-center justify-start">
              <BlobAvatar mode="thinking" />

              <div
                role="status"
                aria-label="AI is typing"
                className={`flex items-center gap-1 rounded-2xl px-4 py-3 ${
                  darkMode
                    ? ' text-zinc-300'
                    : ' text-zinc-500'
                }`}
              >
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 rounded-full bg-current animate-bounce"
                    style={{
                      animationDelay: `${dot * 150}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 2 && (
          <div className="px-5 pb-2 flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className={`text-[11px] px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10'
                    : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-600'
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Inquiry Button */}
        {messages.length <= 2 && (
        <div className="px-5 pb-2">
          <button
            type="button"
            onClick={() => sendMessage('I would like to inquire about a project.')}
            disabled={isTyping}
            className={`w-full rounded-xl py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              darkMode
                ? 'bg-white/5 text-zinc-300 border border-white/10 hover:bg-zinc-200/10'
                : 'bg-zinc-100  hover:bg-zinc-200'
            }`}
          >
            Inquire about a project
          </button>
        </div>
)}

        {/* Composer */}
        <div className="px-4 pb-3 pt-1">
          <form
            onSubmit={handleSubmit}
            className={`rounded-2xl border p-3.5 transition-colors ${
              darkMode
                ? 'bg-zinc-950/60 border-white/10 focus-within:border-white/25'
                : 'bg-white border-zinc-200/90 focus-within:border-zinc-300 shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
            }`}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about projects, stack, or work..."
              className={`w-full resize-none bg-transparent text-[13px] leading-snug outline-none ${
                darkMode
                  ? 'text-zinc-100 placeholder:text-zinc-500'
                  : 'text-zinc-800 placeholder:text-zinc-400'
              }`}
            />

            {/* Emoji Picker */}
            {showEmojiRow && (
              <div className="mb-2 flex items-center gap-2 pt-1">
                {['👋', '💻', '🚀', '✨', '📩'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleAddEmoji(emoji)}
                    className="text-sm hover:scale-110 transition-transform cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Toolbar */}
            <div className="mt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-3 text-zinc-400">
                <button
                  type="button"
                  onClick={() => setShowEmojiRow((prev) => !prev)}
                  aria-label="Insert emoji"
                  className="hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9" x2="9.01" y2="9" />
                    <line x1="15" y1="9" x2="15.01" y2="9" />
                  </svg>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] tabular-nums text-zinc-400">
                  {input.length}/{MAX_CHARS}
                </span>

                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  aria-label="Send message"
                  className={`h-8 w-8 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    darkMode
                      ? 'bg-zinc-100 text-zinc-900 hover:bg-white'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  }`}
                >
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <line x1="12" y1="19" x2="12" y2="5" />
                    <polyline points="5 12 12 5 19 12" />
                  </svg>
                </button>
              </div>
            </div>
          </form>

          <p className="mt-2 text-center text-[11px] text-zinc-400">
            <strong className="font-semibold text-zinc-500 dark:text-zinc-300">
              Enter
            </strong>{' '}
            for a new line · Tap{' '}
            <strong className="font-semibold text-zinc-500 dark:text-zinc-300">
              Send
            </strong>{' '}
            to post
          </p>
        </div>
      </div>

      {/* Floating Pill Button */}
      <button
        type="button"
        onClick={toggleChat}
        aria-label="Toggle AI chat"
        className={`group inline-flex items-center gap-2.5 rounded-full px-4 py-3 text-xs font-medium backdrop-blur-md transition-all duration-300 cursor-pointer ${
          darkMode
            ? 'bg-zinc-900/90 text-zinc-100 border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:bg-zinc-800'
            : 'bg-white/90 text-zinc-800 border border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.08)] hover:bg-white'
        }`}
      >
        <svg
          className="w-4 h-4 transition-transform duration-300 group-hover:scale-110"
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
