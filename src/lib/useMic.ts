import {useEffect, useRef, useState} from 'react';

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {resultIndex?: number; results: ArrayLike<ArrayLike<{transcript: string}> & {isFinal?: boolean}>}) => void) | null;
  onerror: ((e: {error?: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor};
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Dictation: onText receives each newly finished chunk exactly once. */
export function useMic(onText: (chunk: string) => void) {
  const supported = getSpeechRecognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  const stop = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const start = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return false;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = event => {
      const parts: string[] = [];
      for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript?.trim();
        if (text && (res.isFinal === undefined || res.isFinal)) parts.push(text);
      }
      if (parts.length) onText(parts.join(' '));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
    return true;
  };

  return {supported, listening, start, stop};
}
