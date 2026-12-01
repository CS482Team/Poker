import type { Card, Rank, Suit } from "@shared/Card"

export interface HandRanking {
  name: string
  description: string
  cards: Card[]
  counts: number // how many of the cards (from the left) make the hand; the rest are kickers
}

const RANKS: Record<string, Rank> = { T: 10, J: 11, Q: 12, K: 13, A: 14 }
const SUITS: Record<string, Suit> = { C: "clubs", D: "diamonds", H: "hearts", S: "spades" }

/* "AS KD" → ace of spades, king of diamonds */
function hand(text: string): Card[] {
  return text.split(" ").map(([rank, suit]) => ({ rank: RANKS[rank] ?? (Number(rank) as Rank), suit: SUITS[suit] }))
}

/* best hand first; the names match HAND_NAMES in the backend's GameService */
export const HAND_RANKINGS: HandRanking[] = [
  { name: "Royal Flush", description: "10 to ace, one suit", cards: hand("TS JS QS KS AS"), counts: 5 },
  { name: "Straight Flush", description: "Five in a row, one suit", cards: hand("5C 6C 7C 8C 9C"), counts: 5 },
  { name: "Four of a Kind", description: "Four of one rank", cards: hand("AD AC AH AS 8D"), counts: 4 },
  { name: "Full House", description: "Three and a pair", cards: hand("KC KH KS TS TC"), counts: 5 },
  { name: "Flush", description: "Five of one suit", cards: hand("QC 8C 6C 4C 3C"), counts: 5 },
  { name: "Straight", description: "Five in a row, any suit", cards: hand("2D 3C 4S 5D 6C"), counts: 5 },
  { name: "Three of a Kind", description: "Three of one rank", cards: hand("JD JC JH 5S 8D"), counts: 3 },
  { name: "Two Pair", description: "Two different pairs", cards: hand("6S 6C TC TD KD"), counts: 4 },
  { name: "Pair", description: "Two of one rank", cards: hand("AH AC 2D 6H 8S"), counts: 2 },
  { name: "High Card", description: "Highest card plays", cards: hand("KH JS TS 6H 3D"), counts: 1 },
]
