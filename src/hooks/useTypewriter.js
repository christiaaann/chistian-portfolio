import { useState, useEffect, useMemo } from 'react';

export const useTypewriter = (
  paragraphs,
  speed = 38,
  isPaused = false,
  onTypeChar
) => {
  const [charCount, setCharCount] = useState(0);

  // Pagsamahin lahat ng text para makuha ang total length at ang eksaktong character per index
  const fullText = useMemo(() => {
    return paragraphs
      .map((p) => p.segments.map((s) => s.text).join(''))
      .join('');
  }, [paragraphs]);

  const totalChars = fullText.length;

  useEffect(() => {
    if (isPaused || charCount >= totalChars) return;

    // Bahagyang mas mahaba ang pause kapag period o comma para tunog-tao talaga
    const currentChar = fullText[charCount];
    const extraPause =
      currentChar === '.' || currentChar === '?' || currentChar === '!'
        ? 180
        : currentChar === ','
        ? 90
        : 0;

    const timer = setTimeout(() => {
      if (onTypeChar && currentChar) {
        onTypeChar(currentChar === ' ');
      }
      setCharCount((prev) => prev + 1);
    }, speed + extraPause);

    return () => clearTimeout(timer);
  }, [charCount, totalChars, speed, isPaused, fullText, onTypeChar]);

  const skipToEnd = () => setCharCount(totalChars);
  const resetTyping = () => setCharCount(0);

  return {
    charCount,
    isFinished: charCount >= totalChars,
    skipToEnd,
    resetTyping,
  };
};