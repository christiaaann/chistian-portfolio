import { useState, useRef, useEffect } from 'react';

// Backend URL. Sa local: http://localhost:3001. Sa deployment: URL ng Render o Railway.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const INITIAL_MESSAGES = [
  {
    id: 1,
    role: 'assistant',
    text: "Hi! Ask me anything about Christian's projects, tech stack, or availability.",
  },
];

const QUICK_PROMPTS = [
  'Tech stack?',
  'Recent projects',
  'Open for work?',
];

export const usePortfolioChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  const sendMessage = async (textOverride) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isTyping) return;

    const userMsg = { id: Date.now(), role: 'user', text: trimmed };
    const updatedMessages = [...messages, userMsg];

    setMessages(updatedMessages);
    if (!textOverride) setInput('');
    setIsTyping(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map(({ role, text }) => ({ role, text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Request failed');

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: data.reply,
          form: data.form ?? null,
        },
      ]);
    } catch (error) {
      console.error('Chat Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: 'Error',
        },
      ]);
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
    quickPrompts: QUICK_PROMPTS,
    messagesEndRef,
  };
};