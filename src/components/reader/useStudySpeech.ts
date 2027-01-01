"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReaderBlock, ReaderSection } from "@/lib/billing/docxReaderHtml";

export type VoiceGender = "female" | "male";

export interface SpeechSegment {
  blockKey: string;
  text: string;
}

const FEMALE_NAME_RE =
  /\b(female|woman|asilia|zira|hazel|susan|catherine|aria|jenny|sonia|libby|maisie|natasha|clara|molly|neerja|samantha|victoria|karen|moira|tessa|veena|serena|allison|ava|emma|olivia|sophia|helen|kate|fiona|martha)\b/i;
const MALE_NAME_RE =
  /\b(male|man|chilemba|david|george|mark|richard|sean|guy|christopher|eric|ryan|william|liam|prabhat|daniel|oliver|arthur|alex|fred|aaron|james|thomas|ravi|benjamin|lucas|henry)\b/i;

function scoreVoice(voice: SpeechSynthesisVoice): number {
  let score = 0;
  const lang = (voice.lang || "").toLowerCase();
  const name = voice.name || "";
  if (lang.startsWith("en-ke")) score += 40;
  else if (lang.startsWith("en-gb")) score += 30;
  else if (lang.startsWith("en-us")) score += 25;
  else if (lang.startsWith("en")) score += 15;
  else score -= 50;

  if (/natural|online|neural/i.test(name)) score += 25;
  if (/google/i.test(name)) score += 10;
  if (voice.localService) score += 2;
  return score;
}

function classifyVoiceGender(voice: SpeechSynthesisVoice): VoiceGender | "unknown" {
  const name = voice.name || "";
  if (FEMALE_NAME_RE.test(name)) return "female";
  if (MALE_NAME_RE.test(name)) return "male";
  return "unknown";
}

function pickGenderedVoices(voices: SpeechSynthesisVoice[]): {
  female: SpeechSynthesisVoice | null;
  male: SpeechSynthesisVoice | null;
  usingPitchFallbackForMale: boolean;
  usingPitchFallbackForFemale: boolean;
} {
  if (voices.length === 0) {
    return {
      female: null,
      male: null,
      usingPitchFallbackForMale: false,
      usingPitchFallbackForFemale: false,
    };
  }

  const englishVoices = voices
    .filter((v) => /^en\b/i.test(v.lang || ""))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  const pool = englishVoices.length > 0 ? englishVoices : [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a));

  const females = pool.filter((v) => classifyVoiceGender(v) === "female");
  const males = pool.filter((v) => classifyVoiceGender(v) === "male");
  const unknowns = pool.filter((v) => classifyVoiceGender(v) === "unknown");

  let female: SpeechSynthesisVoice | null = females[0] || null;
  let male: SpeechSynthesisVoice | null = males[0] || null;
  let usingPitchFallbackForMale = false;
  let usingPitchFallbackForFemale = false;

  if (!female && !male) {
    female = pool[0] || null;
    if (pool.length > 1) {
      male = pool[1];
    } else if (female) {
      male = female;
      usingPitchFallbackForMale = true;
    }
  } else if (!female && male) {
    const alt = unknowns.find((v) => v.voiceURI !== male!.voiceURI) || pool.find((v) => v.voiceURI !== male!.voiceURI);
    if (alt) {
      female = alt;
    } else {
      female = male;
      usingPitchFallbackForFemale = true;
    }
  } else if (female && !male) {
    const alt = unknowns.find((v) => v.voiceURI !== female!.voiceURI) || pool.find((v) => v.voiceURI !== female!.voiceURI);
    if (alt) {
      male = alt;
    } else {
      male = female;
      usingPitchFallbackForMale = true;
    }
  }

  return {
    female,
    male,
    usingPitchFallbackForMale,
    usingPitchFallbackForFemale,
  };
}

function sanitizeTextForSpeech(text: string): string {
  return text
    .replace(/(?:\.{2,}|(?:\.\s+){2,})\s*\d{0,4}(?=\s|$)/g, ". ")
    .replace(/_{2,}|-{3,}|—{2,}|={2,}|\*{2,}|~{2,}|[•▪✓◆◦]/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function splitLongTextForSpeech(text: string): string[] {
  const clean = sanitizeTextForSpeech(text);
  if (!clean || !/[A-Za-z0-9]/.test(clean)) return [];
  if (clean.length <= 210) return [clean];

  const sentences = clean.match(/[^.!?]+(?:[.!?]+|$)/g) || [clean];
  const chunks: string[] = [];
  let buffer = "";

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if (buffer && buffer.length + trimmed.length + 1 > 210) {
      chunks.push(buffer);
      buffer = trimmed;
    } else {
      buffer = buffer ? `${buffer} ${trimmed}` : trimmed;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function blockToReadableText(block: ReaderBlock): string {
  if (block.kind === "heading") return block.text;
  if (block.kind === "paragraph") return block.spans.map((s) => s.text).join("");
  if (block.kind === "objectives") {
    return [block.label, block.lead || "", ...block.items].filter(Boolean).join(". ");
  }
  if (block.kind === "callout") {
    const body =
      block.lines && block.lines.length > 0
        ? block.lines.map((ln) => ln.map((s) => s.text).join("")).join(". ")
        : block.spans.map((s) => s.text).join("");
    return `${block.label}. ${body}`.trim();
  }
  if (block.kind === "list") {
    return block.items.map((item) => item.map((s) => s.text).join("")).join(". ");
  }
  if (block.kind === "table") {
    if (block.rows.length === 0) return "";
    const rowSummaries = block.rows.slice(0, 12).map((row) =>
      row
        .map((cell, idx) => (block.headers[idx] ? `${block.headers[idx]}: ${cell}` : cell))
        .filter(Boolean)
        .join(", ")
    );
    return `Table summary. ${rowSummaries.join(". ")}`;
  }
  return "";
}

export function buildSectionSpeechSegments(section: ReaderSection | null): SpeechSegment[] {
  if (!section || section.locked) return [];
  const segments: SpeechSegment[] = [];

  for (const chunk of splitLongTextForSpeech(section.title)) {
    segments.push({ blockKey: `s${section.index}-title`, text: chunk });
  }

  section.blocks.forEach((block, bIdx) => {
    const blockKey = `s${section.index}-b${bIdx}`;
    const raw = blockToReadableText(block);
    if (!raw) return;
    for (const chunk of splitLongTextForSpeech(raw)) {
      segments.push({ blockKey, text: chunk });
    }
  });

  return segments;
}

const VOICE_GENDER_KEY = "bp_reader_voice_gender";
const VOICE_RATE_KEY = "bp_reader_voice_rate";
const VOICE_AUTONEXT_KEY = "bp_reader_voice_autonext";

export function useStudySpeech(
  section: ReaderSection | null,
  options?: { onSectionComplete?: () => void }
) {
  const [supported, setSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [gender, setGenderState] = useState<VoiceGender>("female");
  const [rate, setRateState] = useState<number>(1);
  const [autoAdvance, setAutoAdvanceState] = useState<boolean>(true);
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [segmentIdx, setSegmentIdx] = useState(0);

  const segments = useMemo(() => buildSectionSpeechSegments(section), [section]);
  const utteranceSessionRef = useRef(0);
  const onSectionCompleteRef = useRef(options?.onSectionComplete);

  useEffect(() => {
    onSectionCompleteRef.current = options?.onSectionComplete;
  }, [options?.onSectionComplete]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      setSupported(true);
      setVoices(synth.getVoices());
    };

    try {
      const savedGender = window.localStorage.getItem(VOICE_GENDER_KEY);
      if (savedGender === "female" || savedGender === "male") {
        queueMicrotask(() => setGenderState(savedGender));
      }
      const savedRate = parseFloat(window.localStorage.getItem(VOICE_RATE_KEY) || "");
      if (Number.isFinite(savedRate) && savedRate >= 0.7 && savedRate <= 1.6) {
        queueMicrotask(() => setRateState(savedRate));
      }
      const savedAuto = window.localStorage.getItem(VOICE_AUTONEXT_KEY);
      if (savedAuto === "false") {
        queueMicrotask(() => setAutoAdvanceState(false));
      }
    } catch {
      // Ignore storage error
    }

    queueMicrotask(loadVoices);
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      utteranceSessionRef.current += 1;
      synth.cancel();
    };
  }, []);

  const resolvedVoices = useMemo(() => pickGenderedVoices(voices), [voices]);
  const activeVoice = gender === "female" ? resolvedVoices.female : resolvedVoices.male;

  const stop = useCallback(() => {
    utteranceSessionRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setSegmentIdx(0);
  }, []);

  // Stop speech cleanly whenever topic changes
  const sectionId = section?.id ?? null;
  useEffect(() => {
    utteranceSessionRef.current += 1;
    const resetSession = utteranceSessionRef.current;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    queueMicrotask(() => {
      if (utteranceSessionRef.current !== resetSession) return;
      setStatus("idle");
      setSegmentIdx(0);
    });
  }, [sectionId]);

  const speakAt = useCallback(
    (index: number, nextGender: VoiceGender, nextRate: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      if (segments.length === 0 || index < 0 || index >= segments.length) {
        stop();
        return;
      }

      const synth = window.speechSynthesis;
      utteranceSessionRef.current += 1;
      const session = utteranceSessionRef.current;
      synth.cancel();

      const chosenVoice = nextGender === "female" ? resolvedVoices.female : resolvedVoices.male;
      const chosenPitch =
        nextGender === "male" && resolvedVoices.usingPitchFallbackForMale
          ? 0.85
          : nextGender === "female" && resolvedVoices.usingPitchFallbackForFemale
          ? 1.06
          : 1;

      const enqueue = (idx: number) => {
        if (utteranceSessionRef.current !== session) return;
        if (idx >= segments.length) {
          setStatus("idle");
          setSegmentIdx(0);
          onSectionCompleteRef.current?.();
          return;
        }
        setSegmentIdx(idx);
        setStatus("playing");

        const utt = new SpeechSynthesisUtterance(segments[idx].text);
        if (chosenVoice) {
          utt.voice = chosenVoice;
          if (chosenVoice.lang) utt.lang = chosenVoice.lang;
        } else {
          utt.lang = "en-US";
        }
        utt.rate = nextRate;
        utt.pitch = chosenPitch;

        utt.onend = () => {
          if (utteranceSessionRef.current !== session) return;
          enqueue(idx + 1);
        };
        utt.onerror = () => {
          if (utteranceSessionRef.current !== session) return;
          setStatus("idle");
        };
        synth.speak(utt);
      };

      enqueue(index);
    },
    [resolvedVoices, segments, stop]
  );

  const playOrPause = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || segments.length === 0) return;
    const synth = window.speechSynthesis;

    if (status === "playing") {
      synth.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      synth.resume();
      setStatus("playing");
      return;
    }
    speakAt(segmentIdx < segments.length ? segmentIdx : 0, gender, rate);
  }, [gender, rate, segmentIdx, segments.length, speakAt, status]);

  const stepSegment = useCallback(
    (delta: -1 | 1) => {
      if (segments.length === 0) return;
      const targetIdx = Math.max(0, Math.min(segments.length - 1, segmentIdx + delta));
      if (status === "playing" || status === "paused") {
        speakAt(targetIdx, gender, rate);
      } else {
        setSegmentIdx(targetIdx);
      }
    },
    [gender, rate, segmentIdx, segments.length, speakAt, status]
  );

  const setGender = useCallback(
    (nextGender: VoiceGender) => {
      setGenderState(nextGender);
      try {
        window.localStorage.setItem(VOICE_GENDER_KEY, nextGender);
      } catch {
        // Ignore storage error
      }
      if (status === "playing" || status === "paused") {
        speakAt(segmentIdx, nextGender, rate);
      }
    },
    [rate, segmentIdx, speakAt, status]
  );

  const setRate = useCallback(
    (nextRate: number) => {
      setRateState(nextRate);
      try {
        window.localStorage.setItem(VOICE_RATE_KEY, String(nextRate));
      } catch {
        // Ignore storage error
      }
      if (status === "playing" || status === "paused") {
        speakAt(segmentIdx, gender, nextRate);
      }
    },
    [gender, segmentIdx, speakAt, status]
  );

  const speakFromStart = useCallback(() => {
    if (segments.length === 0) return;
    speakAt(0, gender, rate);
  }, [gender, rate, segments.length, speakAt]);

  const speakFromBlock = useCallback(
    (blockKey: string): boolean => {
      const matchIdx = segments.findIndex((seg) => seg.blockKey === blockKey);
      if (matchIdx < 0) return false;
      speakAt(matchIdx, gender, rate);
      return true;
    },
    [gender, rate, segments, speakAt]
  );

  const setAutoAdvance = useCallback((next: boolean) => {
    setAutoAdvanceState(next);
    try {
      window.localStorage.setItem(VOICE_AUTONEXT_KEY, next ? "true" : "false");
    } catch {
      // Ignore storage error
    }
  }, []);

  const activeSpokenBlockKey =
    status !== "idle" && segments[segmentIdx] ? segments[segmentIdx].blockKey : null;

  return {
    supported,
    status,
    gender,
    rate,
    autoAdvance,
    activeVoiceName: activeVoice?.name || null,
    segmentIdx,
    totalSegments: segments.length,
    activeSpokenBlockKey,
    canListen: supported && segments.length > 0,
    playOrPause,
    stop,
    stepSegment,
    speakFromStart,
    speakFromBlock,
    setGender,
    setRate,
    setAutoAdvance,
  };
}
