import React, { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react";
import { MENTOR_AVATAR_URL } from "../data/arunJourney";
import type { ChatMessage } from "../types/career";

interface VoiceMentorPanelProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  isThinking: boolean;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  useNaturalTts: boolean;
  onToggleNaturalTts: () => void;
  onSendMessage: (text: string) => void;
  onSpeakText: (text: string) => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const VoiceMentorPanel: React.FC<VoiceMentorPanelProps> = ({
  isOpen,
  onClose,
  messages,
  isThinking,
  autoSpeak,
  onToggleAutoSpeak,
  useNaturalTts,
  onToggleNaturalTts,
  onSendMessage,
  onSpeakText,
  isSpeaking,
  onStopSpeaking,
}) => {
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isThinking) return;
    setInputText("");
    onSendMessage(trimmed);
  };

  const stopRecordingFallback = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const startVoiceCapture = async () => {
    setVoiceNotice(null);
    onStopSpeaking();

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      stopRecordingFallback();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = "en-IN";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          setIsListening(false);
          if (transcript) {
            onSendMessage(transcript);
          }
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          if (event.error === "not-allowed") {
            setVoiceNotice("Microphone permission is needed for voice. You can also type below.");
          } else {
            setVoiceNotice("Could not catch that clearly—try speaking again or typing below.");
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
        return;
      } catch {
        // Fall through to MediaRecorder + Gemini transcription
      }
    }

    // Fallback: record audio clip and transcribe with Gemini 3.5 Transcribe
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceNotice("Voice recording is unavailable in this browser. Type your question below!");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 400) return;

        setIsTranscribing(true);
        try {
          const buffer = await blob.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const audioBase64 = btoa(binary);

          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioBase64, mimeType: blob.type || "audio/webm" }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Transcription failed.");
          if (data.transcript) {
            onSendMessage(data.transcript);
          } else {
            setVoiceNotice("Didn't hear words—try again!");
          }
        } catch (err: unknown) {
          setVoiceNotice(err instanceof Error ? err.message : "Could not transcribe audio.");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch {
      setVoiceNotice("Please allow microphone access to talk with Compass.");
    }
  };

  if (!isOpen) return null;

  const latestSuggestions =
    [...messages].reverse().find((m) => m.role === "assistant" && m.suggestions && m.suggestions.length > 0)
      ?.suggestions ?? [
      "Which stream fits me after 10th?",
      "Open my roadmap",
      "Suggest a weekend project",
    ];

  return (
    <aside
      aria-label="Compass AI & Voice Career Mentor"
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-[400px] bg-white border-l border-slate-200 shadow-xl flex flex-col"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {avatarError ? (
            <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              C
            </div>
          ) : (
            <img
              src={MENTOR_AVATAR_URL}
              alt="Compass AI Mentor"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">Compass AI & Voice Guide</h2>
            <p className="text-xs text-slate-500 truncate">Ask questions or say where to go</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close mentor panel"
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Voice Controls Bar */}
      <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={onToggleAutoSpeak}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            autoSpeak
              ? "bg-blue-50 border-blue-200 text-blue-700"
              : "bg-white border-slate-200 text-slate-600"
          }`}
        >
          {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{autoSpeak ? "Auto-Speak On" : "Auto-Speak Off"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleNaturalTts}
          className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          title="Switch between Gemini Natural AI Voice and Instant Browser Voice"
        >
          {useNaturalTts ? "Voice: Natural AI" : "Voice: Instant"}
        </button>

        {isSpeaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Stop Audio
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-800 border border-slate-200/70"
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>
            </div>
            <div className="mt-1 flex items-center gap-2 px-1">
              <span className="text-[11px] text-slate-400 font-mono-tabular">{msg.timestamp}</span>
              {msg.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => onSpeakText(msg.spokenSummary || msg.text)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>Listen</span>
                </button>
              )}
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            <span>Compass is thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts & Voice Action */}
      <div className="px-5 pt-3 pb-4 border-t border-slate-200 bg-white space-y-3">
        {voiceNotice && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {voiceNotice}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {latestSuggestions.slice(0, 3).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              disabled={isThinking}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-xs text-slate-700 font-medium transition-colors cursor-pointer text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Big Friendly Voice Button + Text Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={startVoiceCapture}
            disabled={isTranscribing}
            aria-label={isListening ? "Stop voice listening" : "Speak to Compass"}
            className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
              isListening
                ? "bg-red-600 border-red-600 text-white"
                : "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
            }`}
            title={isListening ? "Listening... Click to stop" : "Tap to speak a question or voice command"}
          >
            {isTranscribing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isListening ? "Listening to Arun..." : "Ask Compass or say 'Open roadmap'..."}
            className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isThinking}
            aria-label="Send message"
            className="p-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
};
