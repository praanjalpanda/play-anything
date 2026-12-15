"use client";

import RoleDealer from "@/components/kit/RoleDealer";

export default function Mafia() {
  return (
    <RoleDealer
      gameId="mafia"
      intro="One person is the moderator and doesn't play. Pass the screen around so everyone sees their role in secret, then hand it to the moderator."
      min={5}
      max={20}
      evil={{ name: "Mafia", icon: "mafia", desc: "Kills one person each night", default: 2 }}
      evilMax={6}
      specials={[
        { name: "Doctor", icon: "doctor", desc: "saves one person each night", optional: true },
        { name: "Detective", icon: "outsider", desc: "checks one person each night", optional: true },
      ]}
      filler={{ name: "Villager", icon: "villager", desc: "Find the mafia" }}
      script={(on) => [
        "Night: everyone closes their eyes.",
        "Mafia, open your eyes and silently pick someone to kill. Mafia, close your eyes.",
        ...(on("Doctor") ? ["Doctor, open your eyes and pick someone to save. Doctor, close your eyes."] : []),
        ...(on("Detective") ? ["Detective, open your eyes and point at someone. Nod if they're mafia. Detective, close your eyes."] : []),
        "Day: everyone opens their eyes. Announce who died, unless the doctor saved them.",
        "Discuss and vote. The most-voted player is out and reveals their role.",
        "Villagers win when all mafia are out. Mafia win when they match the villagers in number.",
      ]}
    />
  );
}
