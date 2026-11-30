// Lernkartei-System (Leitner): Wer eine Karte weiß, sieht sie erst nach immer
// längeren Pausen wieder. Wer sie nicht weiß, fängt bei Fach 0 neu an.
import { todayStr, addDays } from './store.js';

export const INTERVALS = [0, 1, 2, 4, 8, 16, 32]; // Tage bis zur nächsten Wiederholung je Fach
export const MAX_BOX = INTERVALS.length - 1;

export const isDue = c => !c.due || c.due <= todayStr();

export function applyAnswer(card, ok) {
  if (ok) {
    card.box = Math.min((card.box || 0) + 1, MAX_BOX);
    card.due = addDays(todayStr(), INTERVALS[card.box]);
  } else {
    card.box = 0;
    card.due = todayStr();
    card.wrong = (card.wrong || 0) + 1;
  }
  card.seen = (card.seen || 0) + 1;
  if (!card.firstSeen) card.firstSeen = todayStr();
  card.last = todayStr();
}

export function newCard(deckId, front, back, id) {
  return { id, deckId, front, back, box: 0, due: todayStr(), seen: 0 };
}
