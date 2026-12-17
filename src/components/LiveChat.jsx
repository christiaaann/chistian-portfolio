import { Users, X } from 'lucide-react';
import Me from '../assets/profile.png';

// Avatar para sa owner (ikaw) sa live chat
export const HumanAvatar = () => (
  <div className="relative mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-xs font-bold text-white shadow-sm">
    <img className="rounded-full" src={Me} alt="" />
    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400" />
  </div>
);

const formatTime = (s) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// mode: 'ai' | 'requesting' | 'live'
const LiveChat = ({
  darkMode,
  mode,
  cooldownLeft = 0,
  onRequest,
  onEnd,
  onClose,
}) => {
  return (
    <>
      <div
        className={`flex items-center justify-between gap-2 border-b px-5 py-3.5 tt:px-4 transition-colors ${
          mode === 'live'
            ? darkMode
              ? 'border-emerald-500/20 bg-emerald-950/30'
              : 'border-emerald-200/70 bg-emerald-50/70'
            : darkMode
            ? 'border-white/10'
            : 'border-zinc-200/70'
        }`}
      >
        <div className="flex items-center gap-2 shrink-0">
          <span className="relative flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                mode === 'requesting' ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                mode === 'requesting' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </span>

          <span
            className={`text-xs font-medium ${
              mode === 'requesting' ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {mode === 'live'
              ? 'Live with Christian'
              : mode === 'requesting'
              ? 'Requesting...'
              : 'Online'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'ai' && (
            <button
              type="button"
              onClick={onRequest}
              disabled={cooldownLeft > 0}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium tabular-nums transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                darkMode
                  ? 'border-white/10 bg-white/10 text-zinc-200 hover:bg-emerald-500/20 hover:text-emerald-300'
                  : 'border-zinc-200/80 bg-zinc-100 text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              <Users size={14} />
              {cooldownLeft > 0
                ? `Wait for ${formatTime(cooldownLeft)}`
                : 'Request Live Chat'}
            </button>
          )}

          {mode === 'requesting' && (
            <button
              type="button"
              onClick={onEnd}
              className={`cursor-pointer text-[11px] font-medium transition-colors ${
                darkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-zinc-400 hover:text-zinc-600'
              }`}
            >
              Cancel
            </button>
          )}

          {mode === 'live' && (
            <button
              type="button"
              onClick={onEnd}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                darkMode
                  ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                  : 'bg-red-50 text-red-600 hover:bg-red-100'
              }`}
            >
              End Live
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className={`hidden tt:inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                darkMode
                  ? 'bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
              }`}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {mode !== 'ai' && (
        <div
          className={`border-b px-4 py-2 text-center text-[11px] ${
            mode === 'requesting'
              ? darkMode
                ? 'border-amber-500/10 bg-amber-500/10 text-amber-300'
                : 'border-amber-100 bg-amber-50 text-amber-700'
              : darkMode
              ? 'border-emerald-500/10 bg-emerald-500/10 text-emerald-300'
              : 'border-emerald-100 bg-emerald-50 text-emerald-700'
          }`}
        >
          {mode === 'requesting'
            ? 'Request sent. Waiting for Christian to join...'
            : 'You are now chatting directly with Christian.'}
        </div>
      )}
    </>
  );
};

export default LiveChat;