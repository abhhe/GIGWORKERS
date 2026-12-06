import { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceInputButton({
  language = 'en',
  onTranscript,
}: {
  language?: 'en' | 'hi' | 'te';
  onTranscript: (text: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleVoiceClick = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusMsg(
        'Voice input is not supported in this browser. Please type your text in the box instead.'
      );
      return;
    }

    const permissionOk = window.confirm(
      'KAAM-SETU will access your microphone to transcribe speech into editable text. Nothing is saved until you review and confirm. Continue?'
    );
    if (!permissionOk) return;

    try {
      const recognition = new SpeechRec();
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'te' ? 'te-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          onTranscript(transcript);
          setStatusMsg('Recognized text added below. Please review and edit before submitting.');
        }
      };

      recognition.onerror = (event) => {
        setStatusMsg(
          `Microphone error (${event.error}). You can type your details manually in the text box.`
        );
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      setListening(true);
      setStatusMsg('Listening... Speak clearly.');
      recognition.start();
    } catch {
      setListening(false);
      setStatusMsg('Unable to start microphone. Please use text input.');
    }
  };

  return (
    <div className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={handleVoiceClick}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium ${
          listening
            ? 'bg-rose-50 border-rose-300 text-rose-700'
            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
        }`}
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        {listening
          ? 'Listening...'
          : language === 'hi'
            ? 'आवाज़ से लिखें'
            : language === 'te'
              ? 'వాయిస్ ద్వారా రాయండి'
              : 'Voice Input'}
      </button>
      {statusMsg && <span className="text-[11px] text-slate-500">{statusMsg}</span>}
    </div>
  );
}
