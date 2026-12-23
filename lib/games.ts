import type { SpriteName } from "@/lib/sprites";
import { worldGames } from "@/lib/world";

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
  place?: string;
};

const PAL = {
  pink: ["#FF3D8B", "#A855F7"], orange: ["#FF7518", "#FFB900"], teal: ["#00CABA", "#0476C6"], green: ["#2EE59D", "#0E9F6E"],
  lime: ["#A3E635", "#16A34A"], violet: ["#D063FF", "#7F00FF"], sky: ["#4BD7FF", "#2F6BFF"], red: ["#FE366C", "#CF0000"],
  sunset: ["#FFB900", "#FF3D8B"], mint: ["#00EFA5", "#4BD7FF"],
} as const;

const PLACE: Record<string, string> = {
  "tic-tac-toe": "England, 1800s", "four-in-a-row": "Parlour game", "dots-and-boxes": "France, 1889", "flip": "London, 1883",
  "snakes-and-ladders": "India", "nine-mens-morris": "Roman Empire", "morabaraba": "Southern Africa", "achi": "Ghana",
  "tapatan": "Philippines", "dara": "Nigeria and Niger", "pong-hau-ki": "Southern China", "gomoku": "Japan",
  "hex": "Piet Hein, 1942", "sim": "Gustavus Simmons, 1969", "kalah": "United States, 1940", "oware": "Ghana and West Africa",
  "pallanguzhi": "Tamil Nadu, India", "ludo": "England, 1896, from India", "pachisi": "India", "chaupar": "India",
  "chowka-bhara": "Karnataka, India", "senet": "Egypt, around 3100 BC", "royal-game-of-ur": "Mesopotamia, around 2600 BC", "checkers": "England and America",
  "chess": "India, then Europe", "go": "China, over 2,500 years ago", "alquerque": "Moorish Spain", "fanorona": "Madagascar",
  "ugolki": "Russia", "halma": "United States, 1880s", "tablut": "Sápmi, Lapland", "backgammon": "England, 1600s, from Persian and Roman games",
};

const game = (
  id: string, name: string, [min, max]: [number, number], cat: Category, vibe: string,
  icon: SpriteName, pal: keyof typeof PAL, blurb: string, rules: string[],
): GameInfo => ({ id, name, min, max, cat, vibe, icon, color: PAL[pal][0], color2: PAL[pal][1], place: PLACE[id], blurb, rules });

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
    ["Red joins the top and bottom edges, blue joins left and right.", "Take turns claiming one hexagon.", "First unbroken chain across wins."]),
  game("sim", "Sim", [2, 2], "strategy", "Quick", "dots-and-boxes", "pink", "Whoever makes a triangle loses.",
    ["Six dots, fifteen possible lines.", "Take turns colouring one line.", "Make a triangle in your own colour and you lose."]),
  game("kalah", "Kalah", [2, 2], "strategy", "Chill", "pebbles", "orange", "Sow seeds, fill your store.",
    ["Pick a pit on your side and sow its seeds one by one, counter-clockwise.", "Last seed in your store gives you another turn.", "Last seed in your own empty pit captures the pit opposite."]),
  game("oware", "Oware", [2, 2], "strategy", "Strategy", "pebbles", "sunset", "West Africa's grand mancala.",
    ["Sow seeds counter-clockwise from one of your pits.", "Ending on 2 or 3 seeds on their side captures them, and keeps going backwards.", "First to 25 seeds wins. Never starve your opponent."]),
  game("pallanguzhi", "Pallanguzhi", [2, 2], "strategy", "Chill", "pebbles", "green", "Tamil Nadu's pit and pebble game.",
    ["Sow from one of your 7 pits, then keep sowing from the pit after your last seed.", "If that pit is empty, capture the pit beyond it.", "Any pit that reaches 4 goes to its owner. Most seeds wins."]),
  game("ludo", "Ludo", [2, 4], "race", "Luck", "pawn", "red", "Race your four pieces home. India's favourite.",
    ["Roll a 6 to bring a piece out of your base.", "Land on an opponent to send them home. Star and start squares are safe.", "Rolling a 6 or capturing gives another turn. Get all four home to win."]),
  game("pachisi", "Pachisi", [2, 4], "race", "Luck", "pawn", "sunset", "The royal ancestor of Ludo, played with cowrie shells.",
    ["Throw six cowries. The number facing up sets your move, none up is 25.", "A 6, 10 or 25 lets a piece leave the centre and earns another throw.", "Pieces go round the cross and back up the middle. Crossed squares are safe. First to bring all four home wins."]),
  game("chaupar", "Chaupar", [2, 4], "race", "Luck", "pawn", "orange", "Pachisi's twin with long dice.",
    ["Throw three long dice marked 1, 2, 5 and 6 and move the total.", "A throw with a 1 lets a piece enter. Matching dice give another throw.", "Capture by landing on a lone enemy outside the castle squares."]),
  game("chowka-bhara", "Chowka Bhara", [2, 4], "race", "Luck", "pebbles", "green", "Ashta Chamma, the shell game from the epics.",
    ["Throw four shells. 1 to 3 up moves that many, 4 up is 4, none up is 8.", "4 or 8 brings a piece onto the board and earns another throw.", "Your pieces keep circling the outer ring until you capture once. Then they turn inward. First to get all four to the centre wins."]),
  game("senet", "Senet", [2, 2], "race", "Ancient", "pawn", "sunset", "Ancient Egypt's game of passing to the afterlife.",
    ["Throw four sticks. Light sides up give 1 to 4, none up is 5. 1, 4 and 5 throw again.", "Landing on a lone enemy swaps places. Pieces guarded by a neighbour are safe.", "Square 27 is the waters, back to square 15. Bear off all five to win."]),
  game("royal-game-of-ur", "Royal Game of Ur", [2, 2], "race", "Ancient", "star", "teal", "4,500-year-old race from Mesopotamia.",
    ["Roll four pyramid dice and move 0 to 4.", "Rosette squares give another roll. The middle rosette is safe.", "Knock enemies off in the shared lane. Bring all seven home to win."]),
  game("pig", "Pig", [2, 6], "race", "Push your luck", "dice", "pink", "Keep rolling or bank it. Roll a 1 and lose it all.",
    ["Roll as many times as you like, adding up the dice.", "Roll a 1 and you lose that turn's points.", "Hold to bank. First to 100 wins."]),
  game("farkle", "Farkle", [2, 6], "race", "Push your luck", "dice", "orange", "Six dice, big combos, bigger risks.",
    ["Roll six dice and keep at least one scoring die.", "Roll the rest to add more, or bank your turn total.", "A roll with nothing scoring is a farkle: you lose the turn. First to 5,000 wins."]),
  game("generala", "Generala", [1, 4], "race", "Classic", "dice", "violet", "Five dice, three rolls, ten boxes to fill.",
    ["Roll up to three times, holding any dice you like.", "Score the result in one empty category.", "Scores made on the first roll get a bonus. Highest total wins."]),
  game("liars-dice", "Liar's Dice", [2, 6], "race", "Bluff", "dice", "red", "Bid on hidden dice. Call the bluff.",
    ["Everyone secretly looks at their own dice.", "Bid how many of a face are on the whole table. Each bid must go higher.", "Call Liar! Whoever was wrong loses a die. Last player with dice wins."]),
  game("dominoes", "Dominoes", [2, 2], "race", "Classic", "domino", "sky", "Match the ends, empty your hand.",
    ["Play a tile that matches an open end of the line.", "Can't play? Draw from the boneyard.", "First to empty their hand wins. If blocked, fewest pips wins."]),
  game("teen-patti", "Teen Patti", [3, 6], "cards", "Bluff", "cards", "red", "India's three-card showdown. Chips only.",
    ["Everyone antes 1 and gets three cards. Play blind or look at your cards.", "Chaal to stay in, raise to double the stake, or pack. Seen players bet double.", "With two left, ask for a show. Best hand takes the pot."]),
  game("texas-holdem", "Texas Hold'em", [2, 6], "cards", "Bluff", "cards", "green", "Two hole cards, five on the board. Chips only.",
    ["Blinds are 1 and 2. Bet, call, raise or fold each round.", "Three flop cards, then the turn, then the river.", "Best five-card hand from your two and the board wins."]),
  game("blackjack", "Blackjack", [1, 5], "cards", "Classic", "cards", "teal", "Beat the dealer to 21.",
    ["Hit to take cards, stand to stop. Over 21 is a bust.", "The dealer draws to 17.", "Blackjack pays 3:2. Double down on your first two cards."]),
  game("war", "War", [2, 2], "cards", "Luck", "cards", "orange", "Flip, compare, win cards. Ties mean war.",
    ["Each player flips their top card. Higher card takes both.", "On a tie, three cards go face down and the next flip decides it.", "Take the whole deck to win."]),
  game("crazy-eights", "Crazy Eights", [2, 5], "cards", "Quick", "cards", "violet", "Match the suit or rank. Eights are wild.",
    ["Play a card matching the top card's suit or rank.", "An 8 can be played any time and lets you pick the suit.", "Can't play? Draw. First to empty their hand wins."]),
  game("go-fish", "Go Fish", [2, 5], "cards", "Chill", "cards", "sky", "Ask for cards, collect books of four.",
    ["Ask any player for a rank you already hold.", "If they have it, take them all and go again. If not, go fish.", "Four of a rank is a book. Most books wins."]),
  game("old-maid", "Old Maid", [2, 6], "cards", "Luck", "cards", "pink", "Don't get stuck with the odd queen.",
    ["One queen is removed. Throw away pairs as you get them.", "Take a face-down card from the next player.", "Whoever ends up holding the last queen loses."]),
  game("bluff", "Bluff", [3, 6], "cards", "Bluff", "cards", "sunset", "Lie about your cards. Get caught and eat the pile.",
    ["Play 1 to 4 cards face down, claiming they're the rank in sequence.", "Anyone can call bluff. Liars pick up the pile, wrong callers do too.", "First to empty their hand wins."]),
  game("speed", "Speed", [2, 2], "cards", "Frantic", "cards", "lime", "No turns. Fastest hands win.",
    ["Both players play at once onto two centre piles.", "Play a card one higher or lower, aces wrap around.", "First to run out of cards wins."]),
  game("rummy", "Rummy", [2, 4], "cards", "Classic", "cards", "mint", "Make sets and runs, go out first.",
    ["Draw from the stock or the discard pile.", "Meld sets of a rank or runs of a suit, or lay off onto melds.", "Discard to end your turn. Empty your hand to win."]),
  game("gin-rummy", "Gin Rummy", [2, 2], "cards", "Brainy", "cards", "orange", "Ten cards, knock early or go gin.",
    ["Draw, then discard. Build sets and runs in your hand.", "Knock when your unmatched cards total 10 or less.", "Gin (zero left over) earns a 25-point bonus. Watch out for undercuts."]),
  game("hearts", "Hearts", [4, 4], "cards", "Brainy", "cards", "red", "Avoid hearts and the queen of spades.",
    ["Follow suit when you can. 2♣ starts the first trick.", "Hearts are 1 point, Q♠ is 13. Low score is good.", "Take every point to shoot the moon. Game ends at 100."]),
  game("spades", "Spades", [4, 4], "cards", "Strategy", "cards", "sky", "Bid your tricks with a partner.",
    ["Partners sit across. Everyone bids how many tricks they'll take.", "Spades always trump and can't be led until broken.", "Make your team's bid for 10 points a trick. First to 300."]),
  game("twenty-nine", "29", [4, 4], "cards", "Strategy", "cards", "violet", "South Asia's favourite trick-taking game.",
    ["32 cards ranked J, 9, A, 10, K, Q, 8, 7.", "Bid on your first four cards. The winner secretly picks trump.", "Jacks are 3, nines 2, aces and tens 1. Make your bid for a game point."]),
  game("ganjifa", "Ganjifa", [4, 4], "cards", "Ancient", "cards", "sunset", "The Mughal court's round-card game.",
    ["96 cards in 8 suits, with the Shah and Wazir as court cards.", "Follow suit. Highest card of the suit led wins.", "In half the suits, low numbers beat high ones. Most tricks wins."]),
  game("checkers", "Checkers", [2, 2], "strategy", "Classic", "pawn", "red", "Jump, capture, crown your kings.",
    ["Move diagonally forward one square.", "Jump over an enemy piece to capture it. Captures are compulsory, and multi-jumps continue.", "Reach the far row to become a king that moves both ways."]),
  game("chess", "Chess", [2, 2], "strategy", "Brainy", "knight", "violet", "The 1,500-year-old game of kings, born as chaturanga in India.",
    ["Each piece moves its own way. Tap a piece to see its moves.", "Castling and en passant are allowed. A pawn on the last row can become any piece.", "Checkmate the enemy king to win."]),
  game("go", "Go", [2, 2], "strategy", "Brainy", "flip", "teal", "Surround territory on a 9×9 board.",
    ["Black and white take turns placing stones on the intersections.", "A group with no empty neighbours is captured.", "Two passes end the game. Stones plus surrounded space wins, white gets 6.5 komi."]),
  game("alquerque", "Alquerque", [2, 2], "strategy", "Strategy", "pawn", "orange", "The Moorish ancestor of checkers.",
    ["Move forward or sideways along a line to the next point.", "Jump an enemy piece along a line to capture it, and keep jumping.", "Capture every enemy piece or leave them stuck."]),
  game("fanorona", "Fanorona", [2, 2], "strategy", "Brainy", "pawn", "sunset", "Madagascar's capture by approach and withdrawal.",
    ["Slide a piece along a line to an empty neighbour.", "Moving towards a line of enemies, or away from one, captures the whole line.", "Captures are compulsory and can chain. Capture everything to win."]),
  game("ugolki", "Ugolki", [2, 2], "strategy", "Strategy", "pawn", "green", "Russian corners race.",
    ["Move one square up, down, left or right, or jump over any piece.", "Jumps can chain in one turn.", "First to fill the opposite corner wins."]),
  game("halma", "Halma", [2, 2], "strategy", "Strategy", "pawn", "mint", "The 1880s race that became Chinese Checkers.",
    ["Move one square in any direction, or jump over any piece.", "Chain as many jumps as you can in one turn.", "First to move every piece into the opposite corner wins."]),
  game("tablut", "Tablut", [2, 2], "strategy", "Ancient", "crown", "sky", "Viking siege: save or trap the king.",
    ["Pieces move like rooks. Only the king may stop on the central throne.", "Sandwich an enemy between two of yours to capture it.", "Defenders win if the king reaches the edge. Attackers win by surrounding him."]),
  game("backgammon", "Backgammon", [2, 2], "race", "Classic", "dice", "orange", "Race your checkers home and hit the stragglers.",
    ["Roll two dice and move checkers by each number. Doubles move four times.", "Land on a lone enemy checker to send it to the bar.", "Bring all 15 home, then bear them off to win."]),
  game("sea-battle", "Sea Battle", [2, 2], "strategy", "Classic", "outsider", "teal", "Hunt the hidden fleet.",
    ["Each player places five ships in secret.", "Take turns firing at the enemy grid.", "Sink every ship to win."]),
  game("sprouts", "Sprouts", [2, 2], "strategy", "Brainy", "pencil", "lime", "Pencil-and-paper puzzle from Cambridge, 1967.",
    ["Draw a line between two spots, or a loop back to one spot.", "Every new line gets a new spot in its middle. Lines never cross.", "Spots can hold three lines. The last player who can move wins."]),
  game("sketch-it", "Sketch It", [4, 20], "party", "Chaos", "pencil", "pink", "Draw it, your team guesses it.",
    ["The drawer holds Peek to see the secret word.", "Draw it, no letters or numbers.", "Each correct guess in 60 seconds scores a point."]),
  game("sketch-telephone", "Sketch Telephone", [3, 8], "party", "Chaos", "pencil", "violet", "Write, draw, guess, repeat. Watch it fall apart.",
    ["The first player writes a phrase.", "The next draws it, the next guesses the drawing, and so on.", "Reveal the whole chain at the end."]),
  game("spoons", "Spoons", [3, 6], "cards", "Frantic", "cards", "lime", "Collect four of a kind, then grab a spoon.",
    ["Keep four cards, pass one to the next player.", "Four of a kind? Grab a spoon. Then everyone races for the rest.", "No spoon earns a letter. Spell SPOON and you're out."]),
  ...worldGames,
];

export type Shelf = Category | "rows" | "chess" | "draughts" | "hunt" | "sow";
const FAMILIES: [Shelf, string][] = [
  ["rows", "tic-tac-toe four-in-a-row ultimate-tic-tac-toe gomoku connect6 nine-mens-morris six-mens-morris twelve-mens-morris morabaraba shax dara achi tapatan nine-holes tant-fant picaria"],
  ["chess", "chess antichess shatranj chaturanga makruk los-alamos-chess xiangqi shogi minishogi hexapawn breakthrough"],
  ["draughts", "checkers international-draughts brazilian-draughts canadian-draughts russian-draughts italian-draughts turkish-draughts alquerque fanorona konane surakarta sixteen-soldiers lau-kata-kati felli peralikatuma kharbaga zamma pretwa gol-ekuish choko yote"],
  ["hunt", "bagh-chal aadu-puli-attam fox-and-geese asalto hare-and-hounds adugo coyote catch-the-hare wolf-and-sheep kaooa three-musketeers tablut hnefatafl tawlbwrdd brandub ard-ri"],
  ["sow", "kalah oware pallanguzhi congkak toguz-korgool o-an-quan"],
];
const FAMILY = new Map(FAMILIES.flatMap(([shelf, ids]) => ids.split(" ").map((id): [string, Shelf] => [id, shelf])));
export const shelfOf = (g: GameInfo): Shelf => FAMILY.get(g.id) ?? g.cat;

// Three strengths where skill decides, one where dice or a shuffle do, none where the fun is other people
const PEOPLE = "twenty-questions forbidden-words name-place-animal-thing antakshari peg-solitaire".split(" ");
const BOTS = new Map(games.map((g): [string, 0 | 1 | 3] => [g.id, g.cat === "party" || PEOPLE.includes(g.id) ? 0 : g.cat === "race" || g.cat === "cards" ? 1 : 3]));
export const botsFor = (id: string) => BOTS.get(id) ?? 0;

export const playersLabel = (g: GameInfo) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);
export const playersText = (g: GameInfo) => `${playersLabel(g)} player${g.max > 1 ? "s" : ""}`;
