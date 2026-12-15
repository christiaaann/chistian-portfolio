import { useState, useEffect, useRef } from 'react';

const DEFAULT_NOTES = [
  'Still here.',
  'Building AI things.',
  'Open for collabs!',
  'Coffee first ☕',
  'Full-stack mode on.',
];

const SPAM_THRESHOLD = 5;         // Sa ika-5 hover magti-trigger ang warning
const SPAM_WINDOW_MS = 2500;      // Loob ng 2.5 seconds
const WARNING_DELAY_MS = 700;     // Silent pause bago lumabas ang "Hey, stop!"
const WARNING_VISIBLE_MS = 2200;  // Mas matagal na visible delay bago mag-out ang "Hey, stop!"
const RESET_IDLE_MS = 3000;       // Kailangan tumigil sa pag-hover ng 3s bago bumalik sa normal notes

export const useProfileNotes = (notes = DEFAULT_NOTES, onBubbleSound) => {
  const [isHovered, setIsHovered] = useState(false);
  const [noteIndex, setNoteIndex] = useState(0);
  const [noteKey, setNoteKey] = useState(0);
  const [showWarning, setShowWarning] = useState(false);

  const isHoveringRef = useRef(false);
  const isSpammingRef = useRef(false);
  const isWarningInProgressRef = useRef(false); // Para hindi mag-overlap kung mabilis ang sunod-sunod na hover habang nagpe-play ang warning
  const initialShowTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const warningDelayTimerRef = useRef(null);
  const warningHideTimerRef = useRef(null);
  const warningTextResetTimerRef = useRef(null);
  const resetTimerRef = useRef(null);
  const hasShownFirstNoteRef = useRef(false);
  const interactionTimestampsRef = useRef([]);

  const clearAllTimers = () => {
    clearTimeout(initialShowTimerRef.current);
    clearTimeout(hideTimerRef.current);
    clearTimeout(warningDelayTimerRef.current);
    clearTimeout(warningHideTimerRef.current);
    clearTimeout(warningTextResetTimerRef.current);
    clearTimeout(resetTimerRef.current);
  };

  // Auto-peek sa unang load (1.2s delay, visible for 3s)
  useEffect(() => {
    initialShowTimerRef.current = setTimeout(() => {
      if (!isSpammingRef.current) {
        setIsHovered(true);
        setNoteKey((prev) => prev + 1);
        hasShownFirstNoteRef.current = true;
      }
    }, 1200);

    hideTimerRef.current = setTimeout(() => {
      if (!isHoveringRef.current && !isSpammingRef.current) {
        setIsHovered(false);
      }
    }, 4200);

    return () => clearAllTimers();
  }, []);

  // Tahimik na babalik sa normal mode kapag tumigil na sa pag-hover nang 3s
  const scheduleResetAfterIdle = () => {
    clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      isSpammingRef.current = false;
      isWarningInProgressRef.current = false;
      setShowWarning(false);
      interactionTimestampsRef.current = [];
    }, RESET_IDLE_MS);
  };

  // Nagpapakita ng "Hey, stop!" na may delay sa pagpasok at delay bago mag-out
  const triggerWarningSequence = () => {
    scheduleResetAfterIdle();

    // Kung kasalukuyang naka-queue o nakalabas pa ang "Hey, stop!", i-extend lang ang visibility delay niya
    if (isWarningInProgressRef.current) {
      if (isHovered) {
        clearTimeout(warningHideTimerRef.current);
        warningHideTimerRef.current = setTimeout(() => {
          setIsHovered(false);
          isWarningInProgressRef.current = false;
          warningTextResetTimerRef.current = setTimeout(() => {
            if (!isSpammingRef.current) setShowWarning(false);
          }, 350);
        }, WARNING_VISIBLE_MS);
      }
      return;
    }

    isWarningInProgressRef.current = true;
    setIsHovered(false); // Itago muna ang normal bubble kung meron

    clearTimeout(warningDelayTimerRef.current);
    clearTimeout(warningHideTimerRef.current);
    clearTimeout(warningTextResetTimerRef.current);

    // 1. Delay bago lumitaw ang "Hey, stop!"
    warningDelayTimerRef.current = setTimeout(() => {
      setShowWarning(true);
      setIsHovered(true);
      setNoteKey((prev) => prev + 1);
      if (onBubbleSound) onBubbleSound(-1);

      // 2. Delay bago mag-out ang "Hey, stop!"
      warningHideTimerRef.current = setTimeout(() => {
        setIsHovered(false);
        isWarningInProgressRef.current = false;

        // Hintayin matapos ang fade-out animation bago ibalik ang text flag
        warningTextResetTimerRef.current = setTimeout(() => {
          if (!isSpammingRef.current) {
            setShowWarning(false);
          }
        }, 350);
      }, WARNING_VISIBLE_MS);
    }, WARNING_DELAY_MS);
  };

  const triggerInteraction = (advanceNote = true) => {
    // Kung naka-spam mode na at inuulit-ulit pa rin niya:
    // Lalabas ulit ang "Hey, stop!" (walang normal notes) at mae-extend ang idle reset
    if (isSpammingRef.current) {
      triggerWarningSequence();
      return;
    }

    clearTimeout(initialShowTimerRef.current);
    clearTimeout(hideTimerRef.current);

    const now = Date.now();
    const recentInteractions = interactionTimestampsRef.current.filter(
      (timestamp) => now - timestamp < SPAM_WINDOW_MS
    );
    recentInteractions.push(now);
    interactionTimestampsRef.current = recentInteractions;

    // 5th rapid hover/click: Pasok sa spam mode at simulan ang "Hey, stop!" sequence
    if (recentInteractions.length >= SPAM_THRESHOLD) {
      isSpammingRef.current = true;
      clearAllTimers();
      triggerWarningSequence();
      return;
    }

    // Normal note progression
    let nextIndex = noteIndex;
    if (advanceNote) {
      nextIndex = (noteIndex + 1) % notes.length;
      setNoteIndex(nextIndex);
    }

    hasShownFirstNoteRef.current = true;
    setShowWarning(false);
    setIsHovered(true);
    setNoteKey((prev) => prev + 1);
    if (onBubbleSound) onBubbleSound(nextIndex);
  };

  const handleMouseEnter = () => {
    isHoveringRef.current = true;
    triggerInteraction(hasShownFirstNoteRef.current);
  };

  const handleMouseLeave = () => {
    isHoveringRef.current = false;

    if (isSpammingRef.current) {
      scheduleResetAfterIdle();
      return;
    }

    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 3000);
  };

  const handleClick = () => {
    triggerInteraction(true);

    if (!isHoveringRef.current && !isSpammingRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        setIsHovered(false);
      }, 3000);
    }
  };

  return {
    isHovered,
    isSpamming: showWarning,
    noteKey,
    currentNote: showWarning ? 'Hey, stop! 🛑' : notes[noteIndex],
    handleMouseEnter,
    handleMouseLeave,
    handleClick,
  };
};