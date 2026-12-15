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
  game("nine-mens-morris", "Nine Men's Morris", [2, 2], "strategy", "Strategy", "pawn", "orange", "Form mills, take pieces. Roman-era classic.",
    ["Place your 9 pieces one at a time, then slide them along the lines.", "Three in a line is a mill: take one of their pieces.", "Down to 3 pieces, you can fly anywhere. Below 3 or stuck, you lose."]),
  game("morabaraba", "Morabaraba", [2, 2], "strategy", "Strategy", "pawn", "sunset", "Southern Africa's 12-piece mill game.",
    ["Like Nine Men's Morris with 12 pieces each.", "Diagonal lines also count for mills.", "Fly at 3 pieces. Fewer than 3, or no moves, loses."]),
  game("achi", "Achi", [2, 2], "strategy", "Quick", "pawn", "green", "Ghana's tic-tac-toe where pieces move.",
    ["Each player places 4 pieces.", "Then slide one piece along a line to an empty point.", "First to make three in a row wins."]),
  game("tapatan", "Tapatan", [2, 2], "strategy", "Quick", "pawn", "lime", "Three pieces, nine points, endless sliding.",
    ["Each player places 3 pieces.", "Slide pieces along any line, diagonals included.", "First three in a row wins."]),
  game("dara", "Dara", [2, 2], "strategy", "Strategy", "pawn", "red", "Nigerian strategy game of exact threes.",
    ["Place all 12 pieces without making three in a row.", "Then move one step up, down, left or right.", "Exactly three in a row takes an enemy piece. Under 3 pieces loses."]),
  game("pong-hau-ki", "Pong Hau K'i", [2, 2], "strategy", "Quick", "pawn", "mint", "Tiny Chinese blocking game.",
    ["Each player has 2 pieces on a 5-point board.", "Slide a piece to the empty point along a line.", "Leave your opponent with no move to win."]),
  game("gomoku", "Gomoku", [2, 2], "strategy", "Brainy", "tic-tac-toe", "teal", "Five in a row on a big board.",
    ["Take turns placing stones anywhere.", "Five or more in a row in any direction wins.", "Block every open four or it's over."]),
  game("ultimate-tic-tac-toe", "Ultimate Tic-Tac-Toe", [2, 2], "strategy", "Brainy", "tic-tac-toe", "violet", "Tic-tac-toe inside tic-tac-toe.",
    ["Your move's cell decides which small board your opponent plays next.", "Win a small board to claim it.", "Win three small boards in a row to win the game."]),
  game("hex", "Hex", [2, 2], "strategy", "Brainy", "flip", "sky", "Connect your sides. No draws, ever.",
    ["Pink joins the top and bottom edges, cyan joins left and right.", "Take turns claiming one hexagon.", "First unbroken chain across wins."]),
  game("sim", "Sim", [2, 2], "strategy", "Quick", "dots-and-boxes", "pink", "Whoever makes a triangle loses.",
    ["Six dots, fifteen possible lines.", "Take turns colouring one line.", "Make a triangle in your own colour and you lose."]),
  game("kalah", "Kalah", [2, 2], "strategy", "Chill", "pebbles", "orange", "Sow seeds, fill your store.",
    ["Pick a pit on your side and sow its seeds one by one, counter-clockwise.", "Last seed in your store gives you another turn.", "Last seed in your own empty pit captures the pit opposite."]),
  game("oware", "Oware", [2, 2], "strategy", "Strategy", "pebbles", "sunset", "West Africa's grand mancala.",
    ["Sow seeds counter-clockwise from one of your pits.", "Ending on 2 or 3 seeds on their side captures them, and keeps going backwards.", "First to 25 seeds wins. Never starve your opponent."]),
  game("pallanguzhi", "Pallanguzhi", [2, 2], "strategy", "Chill", "pebbles", "green", "Tamil Nadu's pit and pebble game.",
    ["Sow from one of your 7 pits, then keep sowing from the pit after your last seed.", "If that pit is empty, capture the pit beyond it.", "Any pit that reaches 4 goes to its owner. Most seeds wins."]),
];

export const playersLabel = (g: GameInfo) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);
