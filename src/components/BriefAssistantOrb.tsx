import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  CheckCircle2,
  Radio,
  Square,
} from 'lucide-react';
import type { ScopingAnalysis } from '../types/brief';
import type { ThemeMode } from '../hooks/useTheme';
import {
  processAssistantQuery,
  type AssistantAction,
} from '../engine/assistantBrain';

interface BriefAssistantOrbProps {
  analysis: ScopingAnalysis | null;
  theme: ThemeMode;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onExecuteAction: (action: AssistantAction) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actionBadge?: string;
}

type SpeechRecognitionCtor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SUGGESTION_CHIPS = [
  "What's missing?",
  'Read client questions',
  'Explain clarity score',
  'Any vague words?',
  'Toggle theme',
  'Load mobile app demo',
];

export function BriefAssistantOrb({
  analysis,
  theme,
  isOpen,
  onToggleOpen,
  onExecuteAction,
}: BriefAssistantOrbProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am BriefReady Voice AI — your local, zero-hallucination scoping assistant. Tap the orb to speak, ask what is missing, or switch to Dictate Request to scope by voice.',
    },
  ]);
  const [input, setInput] = useState('');
  const [micMode, setMicMode] = useState<'command' | 'dictate'>('command');
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const speechSupported = Boolean(getSpeechRecognition());
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  // Global Alt+Space shortcut to summon Siri/Google Assistant orb
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'Space') {
        e.preventDefault();
        onToggleOpen(!isOpen);
      } else if (e.key === 'Escape' && isOpen) {
        onToggleOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onToggleOpen]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [ttsSupported]);

  const speakText = useCallback(
    (text: string) => {
      if (!voiceEnabled || !ttsSupported || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.04;
        utter.pitch = 1.02;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [voiceEnabled, ttsSupported]
  );

  const handleUserSubmission = useCallback(
    (rawText: string, forceDictate = false) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleaned,
      };

      const queryToRun =
        forceDictate && !/^(analyze|analyse|scope)\b/i.test(cleaned)
          ? `Analyze: ${cleaned}`
          : cleaned;

      const reply = processAssistantQuery(queryToRun, analysis, theme);

      const botMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.text,
        actionBadge: reply.actionBadge,
      };

      setMessages((prev) => [...prev.slice(-14), userMsg, botMsg]);

      if (reply.action) {
        onExecuteAction(reply.action);
      }

      speakText(reply.spokenText);
    },
    [analysis, theme, onExecuteAction, speakText]
  );

  const toggleListening = () => {
    setSpeechError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechCtor = getSpeechRecognition();
    if (!SpeechCtor) {
      setSpeechError(
        'Voice recognition is not supported in this browser. Type a command below — Voice Reply still works!'
      );
      return;
    }

    stopSpeaking();
    const recognition = new SpeechCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalTranscript += piece;
        } else {
          interim += piece;
        }
      }
      setLiveTranscript((finalTranscript + interim).trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setSpeechError('Microphone permission denied. Allow mic access or type your question below.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setSpeechError(`Voice input error: ${event.error}. Try again or type below.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const spoken = finalTranscript.trim();
      setLiveTranscript('');
      if (spoken) {
        handleUserSubmission(spoken, micMode === 'dictate');
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    handleUserSubmission(input, micMode === 'dictate');
    setInput('');
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {/* Siri / Google Assistant Floating Command Sheet */}
      {isOpen && (
        <aside
          aria-label="BriefReady AI Voice Assistant"
          className="animate-fade-up flex w-[min(92vw,390px)] flex-col overflow-hidden rounded-3xl border border-indigo-200/80 bg-white/92 shadow-2xl shadow-indigo-950/20 backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/92 dark:shadow-black/60"
        >
          {/* Top Gradient Header with Live Orb Mini */}
          <div className="relative flex items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-indigo-600/10 via-violet-500/10 to-emerald-500/10 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="relative h-8 w-8">
                <div
                  className={`absolute inset-0 rounded-full blur-[3px] ${
                    isListening || isSpeaking
                      ? 'orb-gradient-listening'
                      : 'orb-gradient-spin'
                  }`}
                />
                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/80 text-white ring-1 ring-white/30">
                  <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                </div>
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  BriefReady Voice AI
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isListening
                    ? 'Listening… speak naturally'
                    : isSpeaking
                      ? 'Speaking response…'
                      : 'Local Siri-style scoping copilot'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  title="Stop speaking"
                  aria-label="Stop speaking"
                  className="rounded-lg bg-rose-500/15 p-1.5 text-rose-600 hover:bg-rose-500/25 dark:text-rose-400 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
              )}
              {ttsSupported && (
                <button
                  type="button"
                  onClick={() => {
                    if (voiceEnabled) stopSpeaking();
                    setVoiceEnabled((v) => !v);
                  }}
                  title={voiceEnabled ? 'Mute voice replies' : 'Unmute voice replies'}
                  aria-label={voiceEnabled ? 'Mute voice replies' : 'Unmute voice replies'}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onToggleOpen(false);
                }}
                aria-label="Close voice assistant"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mode Toggle: Ask Copilot vs Dictate Client Request */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 bg-slate-50/70 px-3.5 py-2 dark:border-white/5 dark:bg-slate-950/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Mode:
            </span>
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-[11px] dark:border-white/10 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setMicMode('command')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors cursor-pointer ${
                  micMode === 'command'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Ask Assistant
              </button>
              <button
                type="button"
                onClick={() => setMicMode('dictate')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition-colors cursor-pointer ${
                  micMode === 'dictate'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Radio className="h-3 w-3" aria-hidden="true" />
                <span>Dictate Request</span>
              </button>
            </div>
          </div>

          {/* Conversation Thread */}
          <div className="max-h-64 space-y-2.5 overflow-y-auto px-4 py-3 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2 leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-indigo-600 text-white shadow-xs'
                      : 'rounded-bl-sm border border-slate-200/80 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.actionBadge && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                    {msg.actionBadge}
                  </span>
                )}
              </div>
            ))}

            {/* Live Waveform Visualizer when Listening or Speaking */}
            {(isListening || isSpeaking) && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 dark:border-indigo-400/30 dark:bg-indigo-500/15">
                <div className="flex h-5 items-center gap-1" aria-hidden="true">
                  {[0, 0.15, 0.3, 0.1, 0.25].map((delay, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${delay}s` }}
                      className={`wave-bar w-1 rounded-full ${
                        isListening
                          ? 'h-4 bg-gradient-to-t from-indigo-500 via-cyan-400 to-emerald-400'
                          : 'h-3.5 bg-gradient-to-t from-violet-500 to-indigo-400'
                      }`}
                    />
                  ))}
                </div>
                <span className="flex-1 text-xs font-medium text-indigo-900 dark:text-indigo-200">
                  {isListening
                    ? liveTranscript ||
                      (micMode === 'dictate'
                        ? 'Speak the client request aloud…'
                        : 'Listening for your question or command…')
                    : 'Speaking grounded summary…'}
                </span>
              </div>
            )}

            {speechError && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                {speechError}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Google Assistant-style Quick Suggestion Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-200/70 px-3.5 py-2 dark:border-white/10">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleUserSubmission(chip, false)}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-200 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Command Input + Big Glowing Mic Trigger */}
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-2 border-t border-slate-200/80 bg-white/80 p-3 dark:border-white/10 dark:bg-slate-950/70"
          >
            <button
              type="button"
              onClick={toggleListening}
              aria-label={isListening ? 'Stop listening' : 'Start voice input'}
              title={
                speechSupported
                  ? isListening
                    ? 'Stop voice input'
                    : 'Tap to speak'
                  : 'Voice recognition unavailable in this browser'
              }
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/40'
                  : 'bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-md shadow-indigo-500/30'
              }`}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                micMode === 'dictate'
                  ? 'Type or speak a raw client request…'
                  : 'Ask BriefReady AI (e.g. "What\'s missing?")'
              }
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
            />

            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-indigo-600 disabled:opacity-40 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}

      {/* Floating Siri / Google Assistant Glowing Orb Launcher */}
      <button
        type="button"
        onClick={() => onToggleOpen(!isOpen)}
        aria-label={isOpen ? 'Close BriefReady Voice AI' : 'Open BriefReady Voice AI'}
        title="BriefReady Voice AI (Alt + Space)"
        className="group relative flex items-center gap-2.5 rounded-full border border-white/40 bg-slate-950/90 py-1.5 pl-1.5 pr-4 text-white shadow-2xl shadow-indigo-900/35 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-indigo-500/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-white/20 dark:bg-slate-900/95 cursor-pointer"
      >
        <span className="relative flex h-11 w-11 items-center justify-center">
          {(isListening || isSpeaking || !isOpen) && (
            <>
              <span
                aria-hidden="true"
                className="orb-ripple absolute inset-0 rounded-full bg-indigo-400/35"
              />
              <span
                aria-hidden="true"
                className="orb-ripple-delayed absolute inset-0 rounded-full bg-emerald-400/25"
              />
            </>
          )}
          <span
            aria-hidden="true"
            className={`absolute inset-0.5 rounded-full blur-[2px] ${
              isListening ? 'orb-gradient-listening' : 'orb-gradient-spin'
            }`}
          />
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/75 ring-1 ring-white/40 backdrop-blur-xs">
            {isListening ? (
              <Mic className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 text-cyan-200 transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
            )}
          </span>
        </span>
        <span className="flex flex-col items-start text-left">
          <span className="font-display text-xs font-bold tracking-tight text-white">
            BriefReady AI
          </span>
          <span className="text-[10px] text-indigo-200/90">
            {isListening ? 'Listening…' : 'Voice & Copilot • Alt+Space'}
          </span>
        </span>
      </button>
    </div>
  );
}
