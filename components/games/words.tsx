"use client";

import { useState } from "react";
import { clock, shuffle, useCountdown } from "@/lib/timer";
import { Bot, useRival } from "@/components/Rivals";
import { chainWord, hangLetter, knows } from "@/lib/bot/words";
import { feedback, finish, sfx } from "@/lib/arcade";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const EASY_LETTERS = "ABCDEFGHIKLMNOPRSTW".split("");
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const SECRETS: Record<string, string[]> = {
  Animal: ["giraffe", "penguin", "octopus", "camel", "peacock", "dolphin", "kangaroo", "owl", "crocodile", "panda"],
  Object: ["umbrella", "toothbrush", "ladder", "mirror", "candle", "backpack", "scissors", "pillow", "clock", "kite"],
  Place: ["airport", "library", "volcano", "desert", "hospital", "zoo", "moon", "temple", "stadium", "island"],
  Food: ["samosa", "pizza", "mango", "biryani", "ice cream", "popcorn", "dosa", "sushi", "chocolate", "pani puri"],
};

export function TwentyQuestions() {
  const [secret, setSecret] = useState<{ cat: string; word: string } | null>(null);
  const [seen, setSeen] = useState(false);
  const [asked, setAsked] = useState(0);
  const [result, setResult] = useState<"" | "guessed" | "stumped">("");

  const start = () => {
    const cat = pick(Object.keys(SECRETS));
    setSecret({ cat, word: pick(SECRETS[cat]) });
    setSeen(false);
    setAsked(0);
    setResult("");
  };

  const ask = () => {
    const n = asked + 1;
    setAsked(n);
    if (n >= 20) {
      setResult("stumped");
      finish("twenty-questions", "done");
    } else feedback("small", sfx.tick);
  };

  if (!secret)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="muted">One player is the answerer. Hand them the screen first.</p>
        <div className="row"><button className="primary xl" onClick={start}>Pick a secret ▶</button></div>
      </div>
    );

  if (!seen)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">ANSWERER ONLY</p>
        <details>
          <summary className="btn primary">Tap to see the secret</summary>
          <p className="word">{secret.word}</p>
        </details>
        <div className="row"><button onClick={() => setSeen(true)}>I&apos;ve memorised it, hide it</button></div>
      </div>
    );

  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="kicker">Category: {secret.cat}</p>
      <p className="huge">{result ? (result === "guessed" ? "GUESSED IT!" : "ANSWERER WINS!") : `${20 - asked} QUESTIONS LEFT`}</p>
      <div className="timer"><div style={{ width: `${((20 - asked) / 20) * 100}%` }} /></div>
      {result ? (
        <>
          <p className="word">{secret.word}</p>
          <div className="row"><button className="primary xl" onClick={start}>New secret ▶</button></div>
        </>
      ) : (
        <div className="row">
          <button className="xl" onClick={ask}>Asked a question</button>
          <button className="primary xl" onClick={() => { setResult("guessed"); finish("twenty-questions", "win"); }}>They guessed it ✓</button>
        </div>
      )}
    </div>
  );
}

export function NamePlaceAnimalThing() {
  const { left, start, stop } = useCountdown();
  const [letter, setLetter] = useState("");
  const [rolling, setRolling] = useState(false);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);

  const roll = () => {
    setRolling(true);
    setDone(false);
    let n = 0;
    const t = setInterval(() => {
      setLetter(pick(EASY_LETTERS));
      sfx.tick();
      if (++n < 12) return;
      clearInterval(t);
      setRolling(false);
      setRound((r) => r + 1);
      start(60);
    }, 70);
  };

  const end = () => {
    stop();
    setDone(true);
    finish("name-place-animal-thing", "done");
  };

  const running = left > 0 && !done;
  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="kicker">Round {Math.max(round, 1)} · grab paper and pens</p>
      <p className={`letter-roll ${rolling ? "rolling" : ""}`}>{letter || "?"}</p>
      <p className="muted">Name · Place · Animal · Thing</p>
      {running ? (
        <>
          <div className="timer"><div style={{ width: `${(left / 60) * 100}%` }} /></div>
          <p className={`status ${left <= 10 ? "urgent" : ""}`}>{clock(left)}</p>
          <div className="row"><button className="primary xl" onClick={end}>STOP! ✋</button></div>
        </>
      ) : round > 0 && !rolling ? (
        <>
          <p className="status">Pens down. Unique answer 10 · shared answer 5 · blank 0</p>
          <div className="row"><button className="primary xl" onClick={roll}>Next letter ▶</button></div>
        </>
      ) : (
        <div className="row"><button className="primary xl" onClick={roll} disabled={rolling}>Roll a letter ▶</button></div>
      )}
      {left === 0 && round > 0 && !done && !rolling && <button className="small" onClick={end}>Time&apos;s up, score it</button>}
    </div>
  );
}

export function Antakshari() {
  const { left, start, stop } = useCountdown();
  const [scores, setScores] = useState([0, 0]);
  const [team, setTeam] = useState(0);
  const [letter, setLetter] = useState("");
  const [choosing, setChoosing] = useState(false);
  const winner = scores.findIndex((s) => s >= 5);

  const turn = () => start(30);
  const sang = () => {
    stop();
    setChoosing(true);
    feedback("medium", sfx.score);
  };
  const nextLetter = (l: string) => {
    setLetter(l);
    setChoosing(false);
    setTeam(1 - team);
  };
  const failed = () => {
    stop();
    const next = [...scores];
    next[1 - team] += 1;
    setScores(next);
    setTeam(1 - team);
    if (next[1 - team] >= 5) finish("antakshari", "win");
    else feedback("medium", sfx.down, "+1");
  };

  return (
    <>
      <div className="teams">
        {["TEAM A", "TEAM B"].map((t, k) => <div key={t} className={`team ${team === k && winner < 0 ? "on" : ""}`}>{t}<b>{scores[k]}</b></div>)}
      </div>
      <div className="box" style={{ textAlign: "center" }}>
        {winner >= 0 ? (
          <>
            <p className="huge">TEAM {winner ? "B" : "A"} WINS!</p>
            <div className="row"><button className="primary xl" onClick={() => { setScores([0, 0]); setLetter(""); }}>Play again</button></div>
          </>
        ) : !letter ? (
          <div className="row"><button className="primary xl" onClick={() => setLetter(pick(EASY_LETTERS))}>Pick the first letter ▶</button></div>
        ) : choosing ? (
          <>
            <p className="muted">What letter did the song end on?</p>
            <div className="letters">{ABC.map((l) => <button key={l} onClick={() => nextLetter(l)}>{l}</button>)}</div>
          </>
        ) : (
          <>
            <p className="kicker">Team {team ? "B" : "A"} sings a song starting with</p>
            <p className="letter-roll">{letter}</p>
            {left > 0 ? (
              <>
                <div className="timer"><div style={{ width: `${(left / 30) * 100}%` }} /></div>
                <div className="row">
                  <button className="primary xl" onClick={sang}>Sang it ✓</button>
                  <button className="xl" onClick={failed}>Couldn&apos;t ✗</button>
                </div>
              </>
            ) : (
              <div className="row"><button className="primary xl" onClick={turn}>Start 30s ▶</button>{letter && <button className="xl" onClick={failed}>Give up</button>}</div>
            )}
          </>
        )}
        <p className="muted">First team to 5 points wins. A team scores when the other one can&apos;t sing.</p>
      </div>
    </>
  );
}

export function WordChain() {
  const { left, start, stop } = useCountdown();
  const [players, setPlayers] = useState(0);
  const [alive, setAlive] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(""), { level } = useRival("word-chain"), bot = level > 0 && alive[turn] > 0;
  const need = used.length ? used[used.length - 1].slice(-1) : "";
  const winner = players && alive.length === 1 ? alive[0] : -1;

  const begin = (n: number) => {
    setPlayers(n);
    setAlive(Array.from({ length: n }, (_, i) => i));
    setTurn(0);
    setUsed([]);
    start(15);
  };

  const out = () => {
    stop();
    // once the person is out there is nobody left to watch the computers finish
    const rest = level && !alive[turn] ? [alive[(turn + 1) % alive.length]] : alive.filter((p) => p !== alive[turn]);
    setAlive(rest);
    setError("");
    feedback("medium", sfx.down);
    if (rest.length === 1) finish("word-chain", level && rest[0] ? "loss" : "win");
    else {
      setTurn(turn % rest.length);
      start(15);
    }
  };

  const submit = (typed = draft) => {
    const w = typed.trim().toLowerCase();
    setDraft("");
    if (!/^[a-z]{2,}$/.test(w)) return setError("letters only, at least 2");
    if (need && w[0] !== need) return setError(`must start with ${need.toUpperCase()}`);
    if (used.includes(w)) return setError("already used");
    setError("");
    setUsed([...used, w]);
    setTurn((turn + 1) % alive.length);
    feedback("small", sfx.place);
    start(15);
  };

  if (!players)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY PLAYERS?</p>
        <div className="row">{[2, 3, 4, 5, 6].map((n) => <button key={n} className="primary xl" onClick={() => begin(n)}>{n}</button>)}</div>
      </div>
    );

  if (winner >= 0)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">PLAYER {winner + 1} WINS!</p>
        <p className="muted">{used.length} words chained</p>
        <div className="row"><button className="primary xl" onClick={() => setPlayers(0)}>Play again</button></div>
      </div>
    );

  if (left === 0)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">TIME&apos;S UP, PLAYER {alive[turn] + 1}</p>
        <div className="row"><button className="primary xl" onClick={out}>They&apos;re out ▶</button></div>
      </div>
    );

  return (
    <div className="box" style={{ textAlign: "center" }}>
      <p className="kicker">Player {alive[turn] + 1}&apos;s turn · {alive.length} left</p>
      <p className="letter-roll">{need ? need.toUpperCase() : "ANY"}</p>
      <div className="timer"><div style={{ width: `${(left / 15) * 100}%` }} /></div>
      <Bot on={bot} step={used.length * 10 + alive.length} wait={1400} act={() => { const w = chainWord(need, used, level); if (w) submit(w); else out(); }} />
      {bot ? <p className="status">Player {alive[turn] + 1} is thinking…</p> : <form className="row" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label>Word <input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus autoComplete="off" /></label>
        <button type="submit" className="primary">Play</button>
        <button type="button" onClick={out}>Give up</button>
      </form>}
      {error && <p className="pk">{error}</p>}
      <p className="muted">{used.slice(-6).join(" → ") || "First word can start with anything."}</p>
    </div>
  );
}

const HANG_WORDS = ["galaxy", "biryani", "keyboard", "elephant", "monsoon", "football", "pyramid", "treasure", "volcano", "festival", "lantern", "puzzle", "jungle", "rocket", "chocolate", "dinosaur", "mountain", "umbrella", "whisper", "carnival"];

export function Hangman() {
  const [word, setWord] = useState("");
  const [draft, setDraft] = useState("");
  const [guessed, setGuessed] = useState<string[]>([]), [typed, setTyped] = useState(false), { level } = useRival("hangman"), bot = level > 0 && typed;
  const misses = guessed.filter((l) => !word.includes(l)).length;
  const solved = !!word && [...word].every((l) => guessed.includes(l));
  const lost = misses >= 6;

  const guess = (l: string) => {
    if (guessed.includes(l) || solved || lost) return;
    const next = [...guessed, l];
    setGuessed(next);
    const nowSolved = [...word].every((c) => next.includes(c));
    const nowLost = next.filter((c) => !word.includes(c)).length >= 6;
    if (nowSolved) finish("hangman", bot ? "loss" : "win");
    else if (nowLost) finish("hangman", bot ? "win" : "done");
    else if (word.includes(l)) feedback("small", sfx.score);
    else feedback("small", sfx.down);
  };

  const begin = (w: string, mine = false) => {
    setTyped(mine);
    setWord(w.toUpperCase());
    setGuessed([]);
    setDraft("");
  };

  if (!word)
    return (
      <div className="box">
        <p>{level ? "Type a word for the computer to guess, or take a random word and guess it yourself." : "Player 1 types a secret word while Player 2 looks away, or let the game pick one."}</p>
        <form className="row" style={{ justifyContent: "flex-start" }} onSubmit={(e) => { e.preventDefault(); if (/^[a-zA-Z]{3,15}$/.test(draft)) begin(draft, true); }}>
          <label>Secret word <input type="password" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" /></label>
          <button type="submit" disabled={!/^[a-zA-Z]{3,15}$/.test(draft)}>Set word</button>
        </form>
        <div className="row"><button className="primary xl" onClick={() => begin(pick(HANG_WORDS))}>Random word ▶</button></div>
      </div>
    );

  return (
    <div className="box" style={{ textAlign: "center" }}>
      <svg className="gallows" viewBox="0 0 120 120" aria-label={`${misses} of 6 wrong guesses`}>
        <path d="M10 110 H70 M30 110 V10 H80 V22" stroke="#c4c0e0" strokeWidth="5" fill="none" strokeLinecap="round" />
        {misses > 0 && <circle cx="80" cy="32" r="10" stroke="#fff" strokeWidth="4" fill="none" />}
        {misses > 1 && <path d="M80 42 V72" stroke="#fff" strokeWidth="4" />}
        {misses > 2 && <path d="M80 50 L66 62" stroke="#fff" strokeWidth="4" strokeLinecap="round" />}
        {misses > 3 && <path d="M80 50 L94 62" stroke="#fff" strokeWidth="4" strokeLinecap="round" />}
        {misses > 4 && <path d="M80 72 L68 90" stroke="#fff" strokeWidth="4" strokeLinecap="round" />}
        {misses > 5 && <path d="M80 72 L92 90" stroke="#fff" strokeWidth="4" strokeLinecap="round" />}
      </svg>
      <Bot on={bot && !solved && !lost} step={guessed.length} act={() => guess(hangLetter([...word].map((l) => (guessed.includes(l) ? l : null)), guessed, level))} />
      <p className="hang-word">{[...word].map((l, i) => <span key={i}>{guessed.includes(l) || lost ? l : "_"}</span>)}</p>
      <p className="status">{solved ? "SOLVED!" : lost ? "OUT OF GUESSES" : `${6 - misses} wrong guesses left`}</p>
      {solved || lost ? (
        <div className="row"><button className="primary xl" onClick={() => setWord("")}>Play again</button></div>
      ) : (
        <div className="letters">
          {ABC.map((l) => (
            <button key={l} disabled={guessed.includes(l) || bot} className={guessed.includes(l) ? (word.includes(l) ? "hit" : "miss") : ""} onClick={() => guess(l)}>{l}</button>
          ))}
        </div>
      )}
    </div>
  );
}

type Q = { q: string; a: string[]; correct: number };
const QUESTIONS: Q[] = [
  { q: "What is the largest planet in our solar system?", a: ["Saturn", "Jupiter", "Neptune", "Earth"], correct: 1 },
  { q: "How many sides does a hexagon have?", a: ["5", "6", "7", "8"], correct: 1 },
  { q: "Which gas do plants absorb from the air for photosynthesis?", a: ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], correct: 2 },
  { q: "What is the capital of Japan?", a: ["Kyoto", "Osaka", "Tokyo", "Seoul"], correct: 2 },
  { q: "Who wrote the play Romeo and Juliet?", a: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"], correct: 1 },
  { q: "What is the chemical symbol for gold?", a: ["Go", "Gd", "Au", "Ag"], correct: 2 },
  { q: "How many players does a football (soccer) team have on the field?", a: ["9", "10", "11", "12"], correct: 2 },
  { q: "Which is the longest river in the world by most measurements?", a: ["Amazon", "Nile", "Yangtze", "Ganga"], correct: 1 },
  { q: "What is the boiling point of water at sea level in Celsius?", a: ["90", "100", "110", "120"], correct: 1 },
  { q: "Which planet is known as the Red Planet?", a: ["Venus", "Mars", "Mercury", "Jupiter"], correct: 1 },
  { q: "What is the national animal of India?", a: ["Lion", "Elephant", "Tiger", "Peacock"], correct: 2 },
  { q: "How many continents are there?", a: ["5", "6", "7", "8"], correct: 2 },
  { q: "Which organ pumps blood around the body?", a: ["Lungs", "Liver", "Brain", "Heart"], correct: 3 },
  { q: "What is the hardest natural substance?", a: ["Gold", "Iron", "Diamond", "Quartz"], correct: 2 },
  { q: "Which ocean is the largest?", a: ["Atlantic", "Indian", "Arctic", "Pacific"], correct: 3 },
  { q: "How many days are in a leap year?", a: ["364", "365", "366", "367"], correct: 2 },
  { q: "Who painted the Mona Lisa?", a: ["Van Gogh", "Picasso", "Leonardo da Vinci", "Michelangelo"], correct: 2 },
  { q: "What is the square root of 144?", a: ["10", "11", "12", "14"], correct: 2 },
  { q: "Which country gifted the Statue of Liberty to the USA?", a: ["UK", "France", "Spain", "Italy"], correct: 1 },
  { q: "What is the smallest prime number?", a: ["0", "1", "2", "3"], correct: 2 },
  { q: "Which instrument has 88 keys?", a: ["Guitar", "Piano", "Violin", "Flute"], correct: 1 },
  { q: "What do bees make?", a: ["Milk", "Silk", "Honey", "Wax only"], correct: 2 },
  { q: "In which country are the pyramids of Giza?", a: ["Mexico", "Egypt", "Peru", "Sudan"], correct: 1 },
  { q: "What is the freezing point of water in Celsius?", a: ["0", "-10", "10", "32"], correct: 0 },
  { q: "How many legs does a spider have?", a: ["6", "8", "10", "12"], correct: 1 },
  { q: "Which language has the most native speakers worldwide?", a: ["English", "Hindi", "Spanish", "Mandarin Chinese"], correct: 3 },
  { q: "What is the main ingredient in guacamole?", a: ["Tomato", "Avocado", "Pea", "Cucumber"], correct: 1 },
  { q: "Which planet has the most prominent rings?", a: ["Saturn", "Mars", "Venus", "Mercury"], correct: 0 },
  { q: "What is 15% of 200?", a: ["20", "25", "30", "35"], correct: 2 },
  { q: "Which is the tallest mountain above sea level?", a: ["K2", "Kangchenjunga", "Mount Everest", "Lhotse"], correct: 2 },
  { q: "Who was the first person to walk on the Moon?", a: ["Buzz Aldrin", "Yuri Gagarin", "Neil Armstrong", "Rakesh Sharma"], correct: 2 },
  { q: "What is the currency of the United Kingdom?", a: ["Euro", "Pound sterling", "Dollar", "Franc"], correct: 1 },
  { q: "How many bones are in the adult human body?", a: ["186", "206", "226", "246"], correct: 1 },
  { q: "Which vitamin does sunlight help the body make?", a: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"], correct: 3 },
  { q: "What is the capital of Australia?", a: ["Sydney", "Melbourne", "Canberra", "Perth"], correct: 2 },
  { q: "Which shape has three sides?", a: ["Square", "Triangle", "Pentagon", "Circle"], correct: 1 },
  { q: "What is H2O commonly called?", a: ["Salt", "Water", "Hydrogen", "Oxygen"], correct: 1 },
  { q: "Which festival is known as the festival of lights?", a: ["Holi", "Diwali", "Eid", "Pongal"], correct: 1 },
  { q: "How many minutes are in a day?", a: ["1,240", "1,440", "1,640", "2,400"], correct: 1 },
  { q: "Which bird is a symbol of peace?", a: ["Crow", "Eagle", "Dove", "Parrot"], correct: 2 },
];

export function Trivia() {
  const [players, setPlayers] = useState(0);
  const [deck, setDeck] = useState<Q[]>([]);
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [chosen, setChosen] = useState(-1), { level } = useRival("trivia"), bot = level > 0 && players > 1 && i % players > 0;
  const rounds = players ? Math.min(10, Math.floor(QUESTIONS.length / players)) : 0;
  const total = rounds * players;
  const over = players > 0 && i >= total;

  const begin = (n: number) => {
    setPlayers(n);
    setDeck(shuffle(QUESTIONS));
    setScores(Array(n).fill(0));
    setI(0);
    setChosen(-1);
  };

  const answer = (k: number) => {
    if (chosen >= 0) return;
    setChosen(k);
    if (k === deck[i].correct) {
      const next = [...scores];
      next[i % players] += 1;
      setScores(next);
      feedback("medium", sfx.score, "+1");
    } else feedback("small", sfx.down);
  };

  const next = () => {
    setChosen(-1);
    setI(i + 1);
    if (i + 1 >= total) finish("trivia", players < 2 ? "done" : level && scores[0] < Math.max(...scores) ? "loss" : "win");
  };

  if (!players)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY PLAYERS?</p>
        <div className="row">{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} className="primary xl" onClick={() => begin(n)}>{n}</button>)}</div>
      </div>
    );

  const board = (
    <div className="teams">
      {scores.map((s, k) => <div key={k} className={`team ${!over && i % players === k ? "on" : ""}`}>P{k + 1}<b>{s}</b></div>)}
    </div>
  );

  if (over) {
    const best = Math.max(...scores);
    return (
      <>
        {board}
        <div className="box" style={{ textAlign: "center" }}>
          <p className="huge">{scores.filter((s) => s === best).length > 1 ? "IT'S A TIE!" : `PLAYER ${scores.indexOf(best) + 1} WINS!`}</p>
          <div className="row"><button className="primary xl" onClick={() => setPlayers(0)}>Play again</button></div>
        </div>
      </>
    );
  }

  const q = deck[i];
  return (
    <>
      {board}
      <div className="box">
        <p className="kicker">Question {i + 1} of {total} · Player {(i % players) + 1}</p>
        <p key={i} className="prompt">{q.q}</p>
        <div className="answers">
          {q.a.map((a, k) => (
            <button key={a} disabled={bot} onClick={() => answer(k)} className={chosen < 0 ? "" : k === q.correct ? "hit" : k === chosen ? "miss" : ""}>{a}</button>
          ))}
        </div>
        <Bot on={bot} step={i * 2 + (chosen < 0 ? 0 : 1)} wait={1500} act={() => (chosen >= 0 ? next() : answer(knows(level) ? q.correct : (q.correct + 1 + Math.floor(Math.random() * 3)) % 4))} />
        {chosen >= 0 && !bot && <div className="row"><button className="primary xl" onClick={next}>Next ▶</button></div>}
      </div>
    </>
  );
}
