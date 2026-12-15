import type { SpriteName } from "@/lib/sprites";

export type Category = "strategy" | "race" | "cards" | "party" | "words";

export type GameInfo = {
  id: string;
  name: string;
  min: number;
  max: number;
  cat: Category;
  vibe: string;
  icon: SpriteName;
  color: string;
  color2: string;
  blurb: string;
  rules: string[];
};

const PAL = {
  pink: ["#FF3D8B", "#A855F7"], orange: ["#FF7518", "#FFB900"], teal: ["#00CABA", "#0476C6"], green: ["#2EE59D", "#0E9F6E"],
  lime: ["#A3E635", "#16A34A"], violet: ["#D063FF", "#7F00FF"], sky: ["#4BD7FF", "#2F6BFF"], red: ["#FE366C", "#CF0000"],
  sunset: ["#FFB900", "#FF3D8B"], mint: ["#00EFA5", "#4BD7FF"],
} as const;

const game = (
  id: string, name: string, [min, max]: [number, number], cat: Category, vibe: string,
  icon: SpriteName, pal: keyof typeof PAL, blurb: string, rules: string[],
): GameInfo => ({ id, name, min, max, cat, vibe, icon, color: PAL[pal][0], color2: PAL[pal][1], blurb, rules });

export const games: GameInfo[] = [
  game("tic-tac-toe", "Tic-Tac-Toe", [2, 2], "strategy", "Quick", "tic-tac-toe", "pink", "Three in a row wins.",
    ["Players take turns placing X and O.", "Get three in a row, across, down or diagonal.", "A full board with no line is a draw."]),
  game("four-in-a-row", "Four in a Row", [2, 2], "strategy", "Brainy", "four-in-a-row", "orange", "Drop discs, line up four.",
    ["Click a column to drop your disc to the lowest free slot.", "Connect four in a row in any direction.", "Block your opponent's lines while building your own."]),
  game("dots-and-boxes", "Dots and Boxes", [2, 2], "strategy", "Brainy", "dots-and-boxes", "teal", "Close a box, steal another turn.",
    ["Take turns drawing one line between two dots.", "Close the fourth side of a box to claim it and move again.", "Most boxes when the grid is full wins."]),
  game("flip", "Flip", [2, 2], "strategy", "Strategy", "flip", "green", "Trap discs to flip them to your color.",
    ["Place a disc so it traps a line of the other colour.", "Every trapped disc flips to your colour.", "No legal move? You pass. Most discs at the end wins."]),
  game("snakes-and-ladders", "Snakes and Ladders", [2, 4], "race", "Luck", "snakes-and-ladders", "lime", "Pure luck race to 100.",
    ["Roll the die and move that many squares.", "Ladders climb, snakes slide you down.", "You need the exact roll to land on 100."]),
  game("charades", "Charades", [4, 20], "party", "Chaos", "charades", "violet", "Two teams, act it out, beat the clock.",
    ["Split into Team A and Team B.", "One actor mimes the word, no talking or pointing at objects.", "Each correct guess in 60 seconds scores a point."]),
  game("outsider", "Outsider", [3, 12], "party", "Bluff", "outsider", "sky", "Everyone knows the place except one.",
    ["Everyone but one player sees the same secret place.", "Ask each other questions to find who doesn't know it.", "Catch the outsider before they work out the place."]),
  game("mafia", "Mafia", [5, 20], "party", "Bluff", "mafia", "red", "Hidden roles. Find the mafia before it's too late.",
    ["A moderator runs the game and doesn't play.", "Mafia kill at night, the town votes someone out by day.", "Town wins when the mafia is gone, mafia wins at parity."]),

  game("would-you-rather", "Would You Rather", [2, 20], "party", "Chill", "bubble", "sunset", "Two choices, no escape.",
    ["Read the dilemma out loud.", "Everyone picks a side and defends it.", "No sitting on the fence."]),
  game("never-have-i-ever", "Never Have I Ever", [3, 20], "party", "Spicy", "bubble", "pink", "Find out who has done what.",
    ["Read the statement out loud.", "Everyone who has done it puts a finger down.", "Last player with fingers up wins."]),
  game("two-truths-and-a-lie", "Two Truths and a Lie", [3, 20], "party", "Bluff", "bubble", "mint", "Spot the lie.",
    ["The speaker gets a topic and tells three stories about it.", "Two are true, one is made up.", "Everyone votes on the lie. Fool the room to score."]),
  game("twenty-questions", "Twenty Questions", [2, 12], "words", "Brainy", "question", "sky", "Yes or no, twenty tries.",
    ["One player secretly sees the answer.", "Everyone else asks yes or no questions.", "Guess it within 20 questions to win."]),
  game("who-am-i", "Who Am I", [3, 20], "party", "Chaos", "question", "violet", "Hold it to your forehead and guess.",
    ["The guesser holds the screen facing the room.", "Teammates give clues without saying the name.", "Score as many as you can in 60 seconds."]),
  game("fishbowl", "Fishbowl", [4, 20], "party", "Chaos", "bubble", "orange", "Same words, three rounds, harder each time.",
    ["Everyone adds secret words to the bowl.", "Round 1 describe, round 2 one word only, round 3 act it out.", "Teams race through the bowl each round."]),
  game("forbidden-words", "Forbidden Words", [4, 20], "words", "Chaos", "bubble", "red", "Describe it without the banned words.",
    ["Your team guesses the word on the card.", "You can't say any of the forbidden words below it.", "Say a banned word and the card is lost."]),
  game("name-place-animal-thing", "Name Place Animal Thing", [2, 20], "words", "Quick", "pencil", "lime", "One letter, four answers, beat the clock.",
    ["Roll a letter and start the timer.", "Write a name, place, animal and thing starting with it.", "Unique answers score 10, shared answers score 5."]),
  game("antakshari", "Antakshari", [4, 20], "words", "Chill", "bubble", "sunset", "Sing a song from the last letter.",
    ["Each team sings a song starting with the current letter.", "The last letter of your song sets the next team's letter.", "Run out of time and the other team scores."]),
  game("word-chain", "Word Chain", [2, 10], "words", "Quick", "pencil", "teal", "Each word starts where the last ended.",
    ["Type a word that starts with the last letter of the previous word.", "No repeats, and beat the timer.", "Fail and you're out. Last player standing wins."]),
  game("hangman", "Hangman", [2, 2], "words", "Classic", "pencil", "sky", "Guess the word before the drawing finishes.",
    ["One player sets a secret word, or let the game pick one.", "Guess one letter at a time.", "Six wrong guesses and it's over."]),
  game("trivia", "Trivia Night", [1, 8], "words", "Brainy", "question", "green", "General knowledge showdown.",
    ["Players take turns answering questions.", "Each correct answer scores a point.", "Most points after ten rounds wins."]),
  game("werewolf", "Werewolf", [6, 20], "party", "Bluff", "moon", "violet", "The village has wolves. Find them.",
    ["A moderator runs the night and doesn't play.", "Wolves hunt at night, the seer and witch use their powers.", "The village votes by day to hang a suspect."]),
  game("wink-murder", "Wink Murder", [5, 20], "party", "Chaos", "eye", "red", "The murderer kills with a wink.",
    ["One secret murderer kills by winking at people.", "Winked-at players count to five and dramatically die.", "The detective must accuse the murderer before everyone dies."]),
];

export const playersLabel = (g: GameInfo) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);
