"use client";

import TimedTeams from "@/components/kit/TimedTeams";

const WORDS = [
  "brushing teeth", "riding a bike", "elephant", "lost wifi", "cricket", "selfie", "dentist", "zombie",
  "pizza delivery", "monkey", "parachute", "exam hall", "traffic jam", "wedding dance", "ghost", "magician",
  "swimming", "flat tyre", "chef", "kangaroo", "haircut", "thunderstorm", "photographer", "boxing",
  "gym bro", "rocket launch", "fishing", "auto rickshaw", "snake charmer", "astronaut", "sneezing", "karaoke",
  "penguin", "surgeon", "yoga", "mosquito", "lifting a car", "waiter", "rollercoaster", "first date",
  "volcano", "detective", "skateboard", "power cut", "juggling", "robot", "online class", "bodyguard",
].map((word) => ({ word }));

export default function Charades() {
  return <TimedTeams gameId="charades" deck={WORDS} intro="Pick one actor. Everyone else on the team guesses. No talking, no pointing at objects." />;
}
