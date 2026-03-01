"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Recipe, PantryItem } from "@/types";
import { getActivePlan, getPantry, setPantry } from "@/lib/storage";
import styles from "./cook.module.css";

type VoiceState = "idle" | "listening" | "thinking" | "speaking";

interface Chef {
  id: string;
  name: string;
  voiceId: string;
  avatar: string;
  tagline: string;
}

const CHEFS: Chef[] = [
  {
    id: "ava",
    name: "Ava",
    voiceId: "gJx1vCzNCD1EQHT212Ls",
    avatar: "/chefs/ava-chef.png",
    tagline: "Warm & encouraging",
  },
  {
    id: "grams",
    name: "G-Rams",
    voiceId: "FzN006Ir5Wbv9XcPs0Gm",
    avatar: "/chefs/james-chef.png",
    tagline: "Middle-aged British chef",
  },
];

interface PantryUpdate {
  ingredient: string;
  new_status: "ok" | "low" | "depleted";
}

export default function CookPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [assistantMessage, setAssistantMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pantryUpdates, setPantryUpdates] = useState<PantryUpdate[]>([]);
  const [waitingForTap, setWaitingForTap] = useState(true);
  const [activeChef, setActiveChef] = useState<Chef>(CHEFS[0]);

  const chefRef = useRef(activeChef);
  useEffect(() => { chefRef.current = activeChef; }, [activeChef]);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const plan = getActivePlan();
    const allMeals: Recipe[] = plan?.days?.flatMap((d: { meals: Recipe[] }) => d.meals) || [];
    const found = allMeals.find((r) => r.id === id);
    if (!found) {
      router.replace("/plan");
      return;
    }
    setRecipe(found);
  }, [id, router]);

  const activeRef = useRef(true);
  const busyRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTranscriptRef = useRef("");

  const handleVoiceCommandRef = useRef<(transcript: string) => void>(() => {});

  const startListeningAuto = useCallback(() => {
    if (!activeRef.current || busyRef.current) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }

    lastTranscriptRef.current = "";

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      const current = finalTranscript || interimTranscript;
      if (current) lastTranscriptRef.current = current;

      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (finalTranscript) {
        debounceRef.current = setTimeout(() => {
          const text = lastTranscriptRef.current.trim();
          if (text) {
            lastTranscriptRef.current = "";
            handleVoiceCommandRef.current(text);
          }
        }, 800);
      }
    };

    recognition.onerror = () => {
      if (activeRef.current && !busyRef.current) {
        setTimeout(() => startListeningAuto(), 500);
      }
    };

    recognition.onend = () => {
      if (lastTranscriptRef.current.trim() && !busyRef.current) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        const text = lastTranscriptRef.current.trim();
        lastTranscriptRef.current = "";
        handleVoiceCommandRef.current(text);
        return;
      }
      if (activeRef.current && !busyRef.current) {
        setTimeout(() => startListeningAuto(), 300);
      }
    };

    recognitionRef.current = recognition;
    setVoiceState("listening");
    try { recognition.start(); } catch {}
  }, []);

  const speakWithBrowser = useCallback((text: string) => {
    if (!window.speechSynthesis) {
      busyRef.current = false;
      setVoiceState("listening");
      startListeningAuto();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const isJames = chefRef.current.id === "grams";
    const preferred = isJames
      ? voices.find((v) => v.name.includes("Daniel") || v.name.includes("Arthur"))
        || voices.find((v) => v.lang.startsWith("en-GB") && v.localService)
      : voices.find((v) => v.name.includes("Samantha"))
        || voices.find((v) => v.lang.startsWith("en") && v.localService);
    if (preferred) utterance.voice = preferred;
    utterance.onend = () => {
      busyRef.current = false;
      setVoiceState("listening");
      startListeningAuto();
    };
    utterance.onerror = () => {
      busyRef.current = false;
      setVoiceState("listening");
      startListeningAuto();
    };
    window.speechSynthesis.speak(utterance);
  }, [startListeningAuto]);

  const speakText = useCallback(async (text: string) => {
    busyRef.current = true;
    setVoiceState("speaking");
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceId: chefRef.current.voiceId }),
      });

      if (!res.ok) {
        console.warn("ElevenLabs TTS unavailable, using browser speech");
        speakWithBrowser(text);
        return;
      }

      const blob = await res.blob();
      const audioBlob = new Blob([blob], { type: "audio/mpeg" });
      const url = URL.createObjectURL(audioBlob);

      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }

      const audio = new Audio();
      audio.src = url;
      audioRef.current = audio;

      audio.onended = () => {
        URL.revokeObjectURL(url);
        busyRef.current = false;
        setVoiceState("listening");
        startListeningAuto();
      };
      audio.onerror = (e) => {
        console.error("Audio playback error:", e);
        URL.revokeObjectURL(url);
        busyRef.current = false;
        setVoiceState("listening");
        startListeningAuto();
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.error("Audio play() blocked:", err);
          busyRef.current = false;
          setVoiceState("listening");
          startListeningAuto();
        });
      }
    } catch {
      console.warn("TTS fetch failed, using browser speech");
      speakWithBrowser(text);
    }
  }, [startListeningAuto]);

  const goToStep = useCallback(
    (idx: number) => {
      if (!recipe) return;
      if (idx >= recipe.steps.length) {
        finishCooking();
        return;
      }
      setStepIndex(idx);
      setAssistantMessage(null);
      speakText(recipe.steps[idx]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recipe, speakText]
  );

  handleVoiceCommandRef.current = async (transcript: string) => {
    if (!recipe) return;
    busyRef.current = true;
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    const lower = transcript.toLowerCase().trim();

    if (
      (lower.includes("next") && !lower.includes("?")) ||
      lower === "next step"
    ) {
      goToStep(stepIndex + 1);
      return;
    }

    if (lower.includes("repeat") || lower.includes("again")) {
      speakText(recipe.steps[stepIndex]);
      return;
    }

    setVoiceState("thinking");
    try {
      const res = await fetch("/api/cook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: transcript,
          recipe,
          currentStepIndex: stepIndex,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setAssistantMessage(data.response);
      await speakText(data.response);

      if (data.next_step !== null && data.next_step !== undefined) {
        setStepIndex(data.next_step);
      }
    } catch {
      setAssistantMessage("Sorry, I didn't catch that. Could you try again?");
      busyRef.current = false;
      setVoiceState("listening");
      startListeningAuto();
    }
  };

  const finishCooking = useCallback(async () => {
    if (!recipe) return;
    activeRef.current = false;
    busyRef.current = true;
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    setVoiceState("idle");
    setDone(true);

    try {
      const currentPantry = getPantry();
      const res = await fetch("/api/pantry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients_used: recipe.ingredients_available,
          current_pantry: currentPantry,
        }),
      });
      const data = await res.json();
      if (data.updates) {
        setPantryUpdates(data.updates);
        const updated: PantryItem[] = currentPantry.map((item) => {
          const update = data.updates.find(
            (u: PantryUpdate) =>
              u.ingredient.toLowerCase() === item.ingredient.toLowerCase()
          );
          return update ? { ...item, status: update.new_status } : item;
        });
        setPantry(updated);
      }
    } catch {
      // Fail silently — pantry update is best-effort
    }
  }, [recipe]);

  if (!recipe) return null;

  const progress = ((stepIndex + 1) / recipe.steps.length) * 100;

  if (done) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: "100%" }} />
        </div>
        <div className={styles.doneScreen}>
          <div className={styles.doneEmoji}>🎉</div>
          <h1 className={styles.doneTitle}>Bon appétit!</h1>
          <p className={styles.doneRecipe}>{recipe.name}</p>

          {pantryUpdates.length > 0 && (
            <div className={styles.updatesCard}>
              <h2 className={styles.updatesTitle}>Pantry updates</h2>
              <div className={styles.updatesList}>
                {pantryUpdates.map((u) => (
                  <div key={u.ingredient} className={styles.updateItem}>
                    <span className={styles.updateName}>{u.ingredient}</span>
                    <span
                      className={`${styles.updateStatus} ${
                        u.new_status === "ok"
                          ? styles.updateOk
                          : u.new_status === "low"
                            ? styles.updateLow
                            : styles.updateDepleted
                      }`}
                    >
                      {u.new_status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            className={styles.backToPantry}
            onClick={() => router.push("/")}
          >
            Back to pantry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {waitingForTap && recipe && (
        <div
          className={styles.tapToStart}
          onClick={() => {
            setWaitingForTap(false);
            speakText(recipe.steps[0]);
          }}
        >
          <img
            src={activeChef.avatar}
            alt={activeChef.name}
            className={styles.tapChefAvatar}
          />
          <p className={styles.tapLabel}>Tap to start cooking</p>
          <p className={styles.tapSub}>{activeChef.name} will guide you through each step</p>

          <div className={styles.tapChefSwitch}>
            {CHEFS.map((chef) => (
              <button
                key={chef.id}
                className={`${styles.tapChefBtn} ${activeChef.id === chef.id ? styles.tapChefBtnActive : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveChef(chef);
                }}
              >
                <img src={chef.avatar} alt={chef.name} className={styles.tapChefMini} />
                <span>{chef.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={styles.progressBar}>
        <div
          className={styles.progressFill}
          style={{ width: `${progress}%` }}
        />
      </div>

      <header className={styles.header}>
        <button
          className={styles.exitButton}
          onClick={() => router.push("/plan")}
        >
          ✕
        </button>
        <span className={styles.recipeName}>
          🍳 {recipe.name}
        </span>
        <span className={styles.stepCounter}>
          {stepIndex + 1} / {recipe.steps.length}
        </span>
      </header>

      <div className={styles.stepArea}>
        <div className={styles.stepLabel}>Step {stepIndex + 1}</div>
        <p className={styles.stepText} key={stepIndex}>
          {recipe.steps[stepIndex]}
        </p>

        {assistantMessage && (
          <div className={styles.assistantBubble}>
            <span className={styles.assistantEmoji}>👨‍🍳</span>
            <p className={styles.assistantText}>{assistantMessage}</p>
          </div>
        )}

        <div className={styles.chefPicker}>
          {CHEFS.map((chef) => (
            <button
              key={chef.id}
              className={`${styles.chefOption} ${activeChef.id === chef.id ? styles.chefActive : ""}`}
              onClick={() => setActiveChef(chef)}
            >
              <img
                src={chef.avatar}
                alt={chef.name}
                className={styles.chefAvatar}
              />
              <span className={styles.chefName}>{chef.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.statusBar}>
        <span className={styles.statusText}>
          <span className={styles.statusDot} />
          {voiceState === "speaking" ? "Speaking…" : voiceState === "thinking" ? "Thinking…" : "Listening…"}
        </span>
      </div>

      <div className={styles.controls}>
        <button
          className={styles.navButton}
          disabled={stepIndex === 0 || voiceState === "speaking" || voiceState === "thinking"}
          onClick={() => goToStep(stepIndex - 1)}
        >
          ←
        </button>

        <div className={styles.micWrapper}>
          {voiceState === "listening" && <div className={styles.pulseRing} />}
          <div
            className={`${styles.micButton} ${voiceState === "listening" ? styles.micListening : ""}`}
          >
            🎙️
          </div>
        </div>

        {stepIndex < recipe.steps.length - 1 ? (
          <button
            className={styles.navButton}
            disabled={voiceState === "speaking" || voiceState === "thinking"}
            onClick={() => goToStep(stepIndex + 1)}
          >
            →
          </button>
        ) : (
          <button
            className={`${styles.navButton} ${styles.doneButton}`}
            disabled={voiceState === "speaking" || voiceState === "thinking"}
            onClick={() => finishCooking()}
          >
            ✓
          </button>
        )}
      </div>

      <div className={styles.hint}>
        <p className={styles.hintText}>
          Mic is always on — say &ldquo;next&rdquo;, &ldquo;repeat&rdquo;, or ask anything
        </p>
      </div>
    </div>
  );
}
