"use client";

import { useState } from "react";
import PromptDeck from "@/components/kit/PromptDeck";
import TimedTeams, { type TeamCard } from "@/components/kit/TimedTeams";
import RoleDealer from "@/components/kit/RoleDealer";

const RATHER = [
  "Would you rather always be 10 minutes late or always be 20 minutes early?",
  "Would you rather have no phone for a month or no music for a year?",
  "Would you rather be able to fly or be invisible?",
  "Would you rather eat only street food or only home food for the rest of your life?",
  "Would you rather fight one horse-sized duck or a hundred duck-sized horses?",
  "Would you rather know every language or play every instrument?",
  "Would you rather live without the internet or without air conditioning?",
  "Would you rather read minds or see ten minutes into the future?",
  "Would you rather sing everything you say or dance everywhere you walk?",
  "Would you rather have unlimited travel or unlimited food?",
  "Would you rather lose all your photos or all your chats?",
  "Would you rather be famous but broke or rich but unknown?",
  "Would you rather have a rewind button or a pause button for your life?",
  "Would you rather sleep only two hours a night and feel fine, or sleep twelve and feel amazing?",
  "Would you rather always have to say what you think or never speak again?",
  "Would you rather explore space or the deep ocean?",
  "Would you rather give up spicy food or sweets forever?",
  "Would you rather be the funniest person in the room or the smartest?",
  "Would you rather live in the mountains or by the sea?",
  "Would you rather redo your school exams or your first job interview?",
  "Would you rather have a pet dragon or a pet dinosaur?",
  "Would you rather never be stuck in traffic again or never get sick again?",
  "Would you rather only watch one movie on repeat or never watch a movie again?",
  "Would you rather talk to animals or talk to your future self once?",
  "Would you rather be a world-class chef or a world-class athlete?",
  "Would you rather have a personal robot or a personal chef?",
  "Would you rather live a week in the past or a week in the future?",
  "Would you rather give a speech to a thousand people or sing alone on stage?",
  "Would you rather have super speed or super strength?",
  "Would you rather wake up at 5am every day or stay up until 3am every night?",
];

const NEVER = [
  "Never have I ever fallen asleep in class.", "Never have I ever sent a text to the wrong person.",
  "Never have I ever pretended to be on a call to avoid someone.", "Never have I ever cried at a movie.",
  "Never have I ever forgotten a friend's birthday.", "Never have I ever stayed up all night before an exam.",
  "Never have I ever lied about my age.", "Never have I ever gone a whole day without my phone.",
  "Never have I ever cooked a full meal from scratch.", "Never have I ever been on a plane.",
  "Never have I ever broken something and blamed someone else.", "Never have I ever sung in the shower.",
  "Never have I ever laughed so hard I cried.", "Never have I ever ghosted a group chat.",
  "Never have I ever skipped a class to sleep.", "Never have I ever eaten food off the floor.",
  "Never have I ever gotten lost in my own city.", "Never have I ever binge-watched a whole season in one day.",
  "Never have I ever walked into a glass door.", "Never have I ever faked being sick.",
  "Never have I ever stalked someone's profile for an hour.", "Never have I ever won a competition.",
  "Never have I ever lost my keys inside my own house.", "Never have I ever had a song stuck in my head for a week.",
  "Never have I ever talked to myself out loud in public.", "Never have I ever burned water while cooking.",
  "Never have I ever read the last page of a book first.", "Never have I ever left a party without saying bye.",
];

const TOPICS = [
  "Your childhood", "Food", "Travel", "School", "Family", "Something you're scared of", "A hidden talent",
  "Your first job or internship", "Sports", "Movies and shows", "Pets and animals", "A time you got in trouble",
  "Music", "Your phone", "Something embarrassing", "Friends", "A place you've lived", "Your weirdest habit",
];

const PEOPLE = [
  "Sachin Tendulkar", "Shah Rukh Khan", "Albert Einstein", "Spider-Man", "Harry Potter", "Mahatma Gandhi",
  "Taylor Swift", "Batman", "Cristiano Ronaldo", "Lionel Messi", "Mickey Mouse", "Doraemon", "Iron Man",
  "Sherlock Holmes", "Elon Musk", "APJ Abdul Kalam", "Virat Kohli", "Michael Jackson", "Pikachu", "Shakespeare",
  "Cleopatra", "Napoleon", "Chhota Bheem", "Darth Vader", "Superman", "Mr. Bean", "Amitabh Bachchan", "Usain Bolt",
  "Isaac Newton", "Wonder Woman", "Barbie", "Santa Claus", "Shrek", "Mario", "Sonic", "Frodo",
].map((word) => ({ word }));

const FORBIDDEN: TeamCard[] = [
  { word: "Pizza", banned: ["cheese", "Italy", "slice", "delivery"] },
  { word: "Cricket", banned: ["bat", "ball", "wicket", "over"] },
  { word: "Doctor", banned: ["hospital", "sick", "medicine", "nurse"] },
  { word: "Rain", banned: ["water", "umbrella", "monsoon", "cloud"] },
  { word: "Phone", banned: ["call", "mobile", "screen", "app"] },
  { word: "Teacher", banned: ["school", "class", "student", "exam"] },
  { word: "Beach", banned: ["sand", "sea", "wave", "sun"] },
  { word: "Coffee", banned: ["drink", "caffeine", "cup", "morning"] },
  { word: "Train", banned: ["track", "station", "railway", "ticket"] },
  { word: "Birthday", banned: ["cake", "party", "gift", "candle"] },
  { word: "Guitar", banned: ["strings", "music", "play", "instrument"] },
  { word: "Moon", banned: ["night", "sky", "space", "full"] },
  { word: "Elephant", banned: ["trunk", "big", "grey", "animal"] },
  { word: "Exam", banned: ["test", "marks", "study", "paper"] },
  { word: "Football", banned: ["goal", "kick", "ball", "Messi"] },
  { word: "Library", banned: ["books", "read", "quiet", "borrow"] },
  { word: "Mango", banned: ["fruit", "yellow", "summer", "juice"] },
  { word: "Wedding", banned: ["bride", "groom", "marriage", "ring"] },
  { word: "Laptop", banned: ["computer", "keyboard", "screen", "battery"] },
  { word: "Tiger", banned: ["stripes", "cat", "jungle", "orange"] },
  { word: "Movie", banned: ["film", "cinema", "watch", "actor"] },
  { word: "Rainbow", banned: ["colours", "rain", "sky", "seven"] },
  { word: "Pillow", banned: ["sleep", "bed", "soft", "head"] },
  { word: "Airport", banned: ["plane", "flight", "travel", "luggage"] },
  { word: "Chocolate", banned: ["sweet", "brown", "candy", "cocoa"] },
  { word: "Doctor Strange", banned: ["Marvel", "magic", "Avengers", "cape"] },
  { word: "Umbrella", banned: ["rain", "open", "wet", "sun"] },
  { word: "Ice cream", banned: ["cold", "cone", "dessert", "scoop"] },
  { word: "Hostel", banned: ["room", "college", "mess", "warden"] },
  { word: "Volcano", banned: ["lava", "eruption", "mountain", "hot"] },
];

export function WouldYouRather() {
  return <PromptDeck gameId="would-you-rather" prompts={RATHER} intro="Read each dilemma out loud. Everyone picks a side and defends it." />;
}

export function NeverHaveIEver() {
  return <PromptDeck gameId="never-have-i-ever" prompts={NEVER} intro="Everyone holds up five fingers. If you've done it, put one down. Last hand standing wins." />;
}

export function TwoTruths() {
  return (
    <PromptDeck
      gameId="two-truths-and-a-lie"
      prompts={TOPICS.map((t) => `Topic: ${t}. Tell two true stories and one lie about it.`)}
      intro="Pass the screen to the speaker. They tell three stories on the topic. Everyone votes on which one is the lie."
    />
  );
}

export function WhoAmI() {
  return <TimedTeams gameId="who-am-i" deck={PEOPLE} intro="The guesser holds the screen to their forehead, facing the team. Teammates give clues without saying the name." />;
}

export function ForbiddenWords() {
  return <TimedTeams gameId="forbidden-words" deck={FORBIDDEN} intro="Describe the word on the card. Saying any forbidden word means skip the card." />;
}

export function Fishbowl() {
  const [words, setWords] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(false);

  if (ready)
    return (
      <TimedTeams
        gameId="fishbowl"
        deck={words.map((word) => ({ word }))}
        consume
        phases={["Describe it", "One word only", "Act it out"]}
        intro="Same words every round. When the bowl empties the round moves on."
      />
    );

  const add = () => {
    const w = draft.trim();
    if (w && !words.includes(w)) setWords([...words, w]);
    setDraft("");
  };

  return (
    <div className="box">
      <p>Pass the screen around. Each player secretly adds 3 to 5 words or names. Nobody else should see them.</p>
      <form className="row" style={{ justifyContent: "flex-start" }} onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label>Word <input value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" maxLength={40} /></label>
        <button type="submit">Add to bowl</button>
      </form>
      <p className="status">{words.length} words in the bowl</p>
      <div className="row"><button className="primary xl" disabled={words.length < 10} onClick={() => setReady(true)}>Start (min 10 words) ▶</button></div>
    </div>
  );
}

export function Werewolf() {
  return (
    <RoleDealer
      gameId="werewolf"
      intro="One person is the moderator. Pass the screen around so each player sees their role in secret, then hand it to the moderator."
      min={6}
      max={20}
      evil={{ name: "Werewolf", icon: "moon", desc: "Hunts at night", default: 2 }}
      evilMax={5}
      specials={[
        { name: "Seer", icon: "eye", desc: "learns one player's role each night", optional: true },
        { name: "Witch", icon: "doctor", desc: "has one heal and one poison for the whole game", optional: true },
        { name: "Hunter", icon: "flame", desc: "takes someone down with them when they die", optional: true },
      ]}
      filler={{ name: "Villager", icon: "villager", desc: "Find the wolves" }}
      script={(on) => [
        "Night falls. Everyone closes their eyes.",
        "Werewolves, wake up and silently agree on a victim. Werewolves, sleep.",
        ...(on("Seer") ? ["Seer, wake up and point at a player. Show them that player's role with a thumbs up (wolf) or down. Seer, sleep."] : []),
        ...(on("Witch") ? ["Witch, wake up. Point at tonight's victim. Do you heal them? Do you poison anyone? Witch, sleep."] : []),
        "Morning. Announce who died tonight.",
        ...(on("Hunter") ? ["If the Hunter died, they immediately choose one player to take down with them."] : []),
        "The village debates and votes. The player with the most votes is out and reveals their role.",
        "Village wins when every wolf is out. Wolves win when they equal the villagers.",
      ]}
    />
  );
}

export function WinkMurder() {
  return (
    <RoleDealer
      gameId="wink-murder"
      intro="Sit in a circle where everyone can see each other's eyes. Pass the screen around to deal roles in secret."
      min={5}
      max={20}
      evil={{ name: "Murderer", icon: "eye", desc: "Kills by winking", default: 1 }}
      evilMax={1}
      specials={[{ name: "Detective", icon: "outsider", desc: "catches the murderer" }]}
      filler={{ name: "Citizen", icon: "villager", desc: "Stay alive" }}
      script={() => [
        "The Detective reveals themselves and stands in the middle.",
        "The Murderer kills by secretly winking at a citizen.",
        "A winked-at citizen waits a few seconds, then dies as dramatically as possible.",
        "The Detective has three guesses to name the Murderer.",
        "Detective wins on a correct guess. Murderer wins after killing everyone else, or if all three guesses miss.",
      ]}
    />
  );
}
