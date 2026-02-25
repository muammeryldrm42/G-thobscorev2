import type { Signals } from "./scoring";

export function vibeCommentary(score: number, s: Signals) {
  const reasons: string[] = [];

  if (s.documentation >= 70) reasons.push("README is unusually thorough");
  else if (s.documentation <= 25) reasons.push("docs are thin, onboarding vibe takes a hit");

  if (s.modernity >= 70) reasons.push("modern tooling signals are strong");
  else if (s.modernity <= 35) reasons.push("modern stack hints are limited");

  if (s.cleanliness >= 70) reasons.push("structure looks clean");
  else if (s.cleanliness <= 40) reasons.push("structure feels a bit chaotic");

  if (s.social >= 70) reasons.push("social proof is real");
  if (s.health >= 80) reasons.push("recent activity suggests momentum");

  const pick = reasons.slice(0, 2).join(" + ") || "mixed signals, but there’s something here";

  if (score >= 88) return `This repo radiates production-ready energy. ${pick}. High-trust builder vibes.`;
  if (score >= 72) return `Solid engineering posture. ${pick}. With a bit more polish, this gets scary good.`;
  if (score >= 55) return `Good bones, needs a vibe upgrade. ${pick}. Fix the weak spots and it’ll climb fast.`;
  return `Chaotic-neutral coding aura detected. ${pick}. It might ship… but it might also summon undefined behavior.`;
}
