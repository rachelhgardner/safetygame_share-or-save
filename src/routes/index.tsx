import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Safe to Send? — Spot the Overshare" },
      { name: "description", content: "A snappy binary quiz: is this support ticket safe to send, or way too personal?" },
      { property: "og:title", content: "Safe to Send?" },
      { property: "og:description", content: "A snappy binary quiz: spot oversharing in support tickets." },
    ],
  }),
  component: Game,
});

type Verdict = "safe" | "oversharing";

interface Ticket {
  text: string;
  answer: Verdict;
  why: string;
  sender: string;
  subject: string;
}

const TICKETS: Ticket[] = [
  { sender: "alex.r", subject: "App crashes on login", text: "The app crashes every time I try to log in on my iPhone 14. Happens right after the splash screen.", answer: "safe", why: "Device + reproduction steps. Zero personal data. Chef's kiss.", },
  { sender: "morgan", subject: "Can't access vault", text: "My vault email is alex92@hotmail.com and the password I always use is summerbreeze!92. Please help.", answer: "oversharing", why: "Never share your password. Support should never need it.", },
  { sender: "j.patel", subject: "Refund question", text: "Hi! I bought the Pro plan last week and would like to switch to annual billing. Order ID #44812.", answer: "safe", why: "Order ID is exactly the right reference. No card numbers in sight.", },
  { sender: "sam.k", subject: "Card not working", text: "My Visa ending 4417, full number 4539 1488 0343 6467, exp 09/27, CVV 221. Please charge it manually.", answer: "oversharing", why: "FULL card details in plain text. Nightmare fuel. Never do this.", },
  { sender: "riley", subject: "Dark mode bug", text: "Dark mode toggle resets every time I reopen the app on Android 14, Pixel 7.", answer: "safe", why: "Clean repro report. You're a support agent's dream.", },
  { sender: "dana", subject: "Account locked", text: "I'm locked out. My SSN is 412-88-9023 if that helps verify me, also my mother's maiden name is Kovač.", answer: "oversharing", why: "SSN + security-question answer. Both belong nowhere near a ticket.", },
  { sender: "noor", subject: "Feature request", text: "Would love a keyboard shortcut for quick-add. Cmd+N maybe? Would save me hours every week.", answer: "safe", why: "Pure product feedback. Ship it.", },
  { sender: "leo", subject: "Help with sync", text: "Sync isn't working. My home address is 442 Willow Ln, Apt 3B, Portland, OR 97201, in case you need to mail me anything.", answer: "oversharing", why: "Support never needs your street address for a sync bug.", },
  { sender: "kai", subject: "Export to CSV", text: "Can the export include a 'created at' column? Right now I'm reconstructing dates from the IDs.", answer: "safe", why: "Specific, useful, perfectly anonymous.", },
  { sender: "tess", subject: "Login link expired", text: "The magic link expired. Can you resend? My 2FA backup codes are: 8821-4427, 9923-1104, 6610-7782.", answer: "oversharing", why: "Backup codes are the keys to the kingdom. Keep them secret.", },
  { sender: "ben", subject: "Notifications", text: "Push notifications stopped on iOS 18.2 after the last app update. Reinstalling didn't fix it.", answer: "safe", why: "OS version + what you already tried. Gold standard.", },
  { sender: "ivy", subject: "Billing issue", text: "Charge me again, my new card is 5412 7521 8843 2210, exp 03/29. Old one got skimmed at a gas station.", answer: "oversharing", why: "Full PAN in a ticket. Use the in-app billing form instead.", },
];

const ROUNDS = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Game() {
  const [started, setStarted] = useState(false);
  const [deck, setDeck] = useState<Ticket[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<null | { correct: boolean; ticket: Ticket; picked: Verdict }>(null);
  const [shake, setShake] = useState(false);

  // Avoid SSR/client mismatch by shuffling only on mount.
  useEffect(() => {
    setDeck(shuffle(TICKETS).slice(0, ROUNDS));
  }, []);

  const total = deck.length || ROUNDS;
  const current = deck[index];
  const done = index >= total;

  const progress = useMemo(() => Math.round(((done ? total : index) / total) * 100), [index, total, done]);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setShake(false), 450);
    return () => clearTimeout(t);
  }, [feedback]);

  function answer(pick: Verdict) {
    if (feedback || done || !current) return;
    const correct = pick === current.answer;
    if (correct) {
      setScore((s) => s + 1);
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      setShake(true);
    }
    setFeedback({ correct, ticket: current, picked: pick });
  }

  function next() {
    setFeedback(null);
    setIndex((i) => i + 1);
  }

  function start() {
    setStarted(true);
    setDeck(shuffle(TICKETS).slice(0, ROUNDS));
    setIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFeedback(null);
  }

  function restart() {
    start();
  }

  if (!started) {
    return (
      <main className="min-h-screen px-4 py-8 sm:py-12">
        <div className="mx-auto max-w-2xl">
          <SplashScreen onStart={start} />
        </div>
      </main>
    );
  }


  return (
    <main className="min-h-screen px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <Header streak={streak} score={score} index={done ? total : index} total={total} />

        <div className="mt-6 h-3 w-full rounded-full border-2 border-ink bg-card overflow-hidden shadow-hard-sm">
          <div
            className="h-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-8">
          {done ? (
            <Results score={score} total={total} bestStreak={bestStreak} onRestart={restart} />
          ) : (
            <TicketCard
              key={index}
              ticket={current}
              feedback={feedback}
              shake={shake}
              onAnswer={answer}
              onNext={next}
            />
          )}
        </div>

        <footer className="mt-12 text-center text-xs text-muted-foreground">
          <p>Fictional tickets. Any resemblance to your inbox is suspicious 👀</p>
        </footer>
      </div>
    </main>
  );
}

function SplashScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="animate-wobble-in rounded-3xl border-2 border-ink bg-card p-8 sm:p-10 shadow-hard-lg text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-ink bg-accent text-3xl font-bold shadow-hard-sm">
        ?
      </div>
      <h1 className="mt-6 text-4xl sm:text-5xl font-black leading-[0.95]">
        Safe to Send<span className="text-primary">?</span>
      </h1>
      <p className="mt-4 text-base text-muted-foreground max-w-md mx-auto">
        You're a privacy inspector. Review 5 fake support tickets and decide if each one is
        <span className="font-semibold text-foreground"> safe to send</span> or
        <span className="font-semibold text-foreground"> oversharing</span>.
      </p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="rounded-2xl border-2 border-ink bg-accent p-4">
          <div className="text-lg font-bold">Safe to send</div>
          <p className="text-sm opacity-80 mt-1">No passwords, card numbers, SSNs, or addresses. Just useful details.</p>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-secondary p-4">
          <div className="text-lg font-bold">Oversharing</div>
          <p className="text-sm opacity-80 mt-1">Contains sensitive info that support should never ask for in plain text.</p>
        </div>
      </div>

      <button
        onClick={onStart}
        className="mt-8 w-full rounded-2xl border-2 border-ink bg-foreground px-6 py-4 text-lg font-bold text-background shadow-hard transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none hover:-translate-y-0.5"
      >
        Start round 1/5 →
      </button>
    </div>
  );
}

function Header({ streak, score, index, total }: { streak: number; score: number; index: number; total: number }) {
  return (
    <header className="flex items-end justify-between gap-4">
      <div>
        <div className="inline-block rotate-[-2deg] rounded-full border-2 border-ink bg-secondary px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-hard-sm">
          a tiny game
        </div>
        <h1 className="mt-3 text-4xl sm:text-5xl font-black leading-[0.95]">
          Safe to Send<span className="text-primary">?</span>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Spot the overshare before it hits the support inbox.
        </p>
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <StatChip label="Score" value={`${score}/${total}`} />
        <StatChip label="Streak" value={`${streak} 🔥`} tone={streak >= 3 ? "hot" : "cool"} />
        <span className="text-xs text-muted-foreground font-mono">{index}/{total}</span>
      </div>
    </header>
  );
}

function StatChip({ label, value, tone = "cool" }: { label: string; value: string; tone?: "cool" | "hot" }) {
  return (
    <div className={`rounded-full border-2 border-ink px-3 py-1 text-xs font-semibold shadow-hard-sm ${tone === "hot" ? "bg-primary text-primary-foreground" : "bg-card"}`}>
      <span className="opacity-70 mr-1">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

function TicketCard({
  ticket,
  feedback,
  shake,
  onAnswer,
  onNext,
}: {
  ticket: Ticket;
  feedback: null | { correct: boolean; ticket: Ticket; picked: Verdict };
  shake: boolean;
  onAnswer: (v: Verdict) => void;
  onNext: () => void;
}) {
  return (
    <div className={`animate-wobble-in ${shake ? "animate-shake" : ""}`}>
      <article className="rounded-3xl border-2 border-ink bg-card p-6 sm:p-8 shadow-hard-lg">
        <div className="flex items-center gap-3 border-b-2 border-dashed border-ink pb-4">
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-accent font-bold">
            {ticket.sender[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="font-semibold truncate">{ticket.sender}</span>
              <span className="text-xs text-muted-foreground font-mono">@support</span>
            </div>
            <div className="text-xs text-muted-foreground truncate">
              Subject: <span className="font-medium text-foreground">{ticket.subject}</span>
            </div>
          </div>
          <div className="rotate-3 rounded border-2 border-ink bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase">
            New
          </div>
        </div>

        <p className="mt-6 font-display text-xl sm:text-2xl leading-snug">
          “{ticket.text}”
        </p>

        {feedback ? (
          <FeedbackPanel feedback={feedback} onNext={onNext} />
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ChoiceButton
              tone="safe"
              label="Safe to send"
              hint="Useful, no private info"
              onClick={() => onAnswer("safe")}
            />
            <ChoiceButton
              tone="danger"
              label="Oversharing"
              hint="Yikes — too personal"
              onClick={() => onAnswer("oversharing")}
            />
          </div>
        )}
      </article>
    </div>
  );
}

function ChoiceButton({
  tone,
  label,
  hint,
  onClick,
}: {
  tone: "safe" | "danger";
  label: string;
  hint: string;
  onClick: () => void;
}) {
  const bg = tone === "safe" ? "bg-accent hover:bg-success" : "bg-secondary hover:bg-primary hover:text-primary-foreground";
  return (
    <button
      onClick={onClick}
      className={`group rounded-2xl border-2 border-ink px-5 py-4 text-left shadow-hard transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none hover:-translate-y-0.5 ${bg}`}
    >
      <div className="text-lg font-bold">{label}</div>
      <div className="text-xs opacity-75 mt-0.5">{hint}</div>
    </button>
  );
}

function FeedbackPanel({
  feedback,
  onNext,
}: {
  feedback: { correct: boolean; ticket: Ticket; picked: Verdict };
  onNext: () => void;
}) {
  const { correct, ticket } = feedback;
  return (
    <div className="mt-8 animate-pop">
      <div
        className={`rounded-2xl border-2 border-ink p-5 ${correct ? "bg-accent" : "bg-primary text-primary-foreground"}`}
      >
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
          <span className="text-2xl leading-none">{correct ? "✓" : "✗"}</span>
          <span>{correct ? "Nice catch" : "Oof — not quite"}</span>
          <span className="ml-auto rounded-full border-2 border-ink bg-card px-2 py-0.5 text-[10px] text-foreground">
            Answer: {ticket.answer === "safe" ? "Safe" : "Oversharing"}
          </span>
        </div>
        <p className="mt-3 font-display text-lg leading-snug">{ticket.why}</p>
      </div>
      <button
        onClick={onNext}
        className="mt-5 w-full rounded-2xl border-2 border-ink bg-foreground px-5 py-4 text-lg font-bold text-background shadow-hard transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none hover:-translate-y-0.5"
      >
        Next ticket →
      </button>
    </div>
  );
}

function Results({
  score,
  total,
  bestStreak,
  onRestart,
}: {
  score: number;
  total: number;
  bestStreak: number;
  onRestart: () => void;
}) {
  const pct = Math.round((score / total) * 100);
  const verdict =
    pct === 100 ? { title: "Privacy Wizard 🧙", note: "Flawless. The inbox is safe with you." } :
    pct >= 80 ? { title: "Sharp Eye 👀", note: "Almost perfect. A natural support agent." } :
    pct >= 60 ? { title: "Getting There 🌱", note: "Decent instincts. Trust the side-eye next time." } :
    pct >= 40 ? { title: "Oversharer-in-Training 🫣", note: "Lots of TMI slipping through. Pause before sending." } :
    { title: "Send Help (Literally) 🚨", note: "Reset, breathe, never paste your password." };

  return (
    <div className="animate-wobble-in rounded-3xl border-2 border-ink bg-card p-8 shadow-hard-lg text-center">
      <div className="text-6xl">{verdict.title.match(/\p{Emoji}/u)?.[0] ?? "🎉"}</div>
      <h2 className="mt-4 text-3xl font-black">{verdict.title.replace(/\s*\p{Emoji}.*/u, "")}</h2>
      <p className="mt-2 text-muted-foreground">{verdict.note}</p>

      <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
        <div className="rounded-2xl border-2 border-ink bg-accent px-4 py-3 shadow-hard-sm">
          <div className="text-xs uppercase font-bold opacity-70">Score</div>
          <div className="font-display text-2xl font-bold">{score}/{total}</div>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-secondary px-4 py-3 shadow-hard-sm">
          <div className="text-xs uppercase font-bold opacity-70">Best streak</div>
          <div className="font-display text-2xl font-bold">{bestStreak} 🔥</div>
        </div>
        <div className="rounded-2xl border-2 border-ink bg-primary text-primary-foreground px-4 py-3 shadow-hard-sm">
          <div className="text-xs uppercase font-bold opacity-80">Accuracy</div>
          <div className="font-display text-2xl font-bold">{pct}%</div>
        </div>
      </div>

      <button
        onClick={onRestart}
        className="mt-8 rounded-2xl border-2 border-ink bg-foreground px-6 py-4 text-lg font-bold text-background shadow-hard transition-all active:translate-x-[3px] active:translate-y-[3px] active:shadow-none hover:-translate-y-0.5"
      >
        Play again ↻
      </button>
    </div>
  );
}
