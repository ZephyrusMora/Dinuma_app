/*
 * GovishethaValidator
 *
 * Full validation flow for a scanned Govisetha lottery ticket:
 *
 * 1. Parse QR data into ticket fields.
 * 2. Verify it's actually a Govisetha ticket (name check) → ERROR if not.
 * 3. Date-based routing:
 *    a. Draw date > today (future draw):
 *       - If draw date is > 6 months away  → ERROR: too far in future (ticket may be invalid).
 *       - If draw date is ≤ 6 months away  → OK: results not yet released, store as pending.
 *    b. Draw date ≤ today (draw has passed / is today):
 *       - Fetch results from Supabase.
 *       - If no results found             → ERROR: results not yet published.
 *       - If results found               → Compare ticket numbers/letter → return prize tier or no-win.
 *
 * QR raw string format (tab/space separated):
 *   "Govi Setha  4297  2025/12/26  081042970312896  Z  39  45  56  65"
 *    name        draw# date        barcode           L  n1  n2  n3  n4
 */
 
import { Govisetha } from '../models/lotteries/Govisetha';
import { fetchGovishethaResult, GovishethaDrawResult } from '../services/GovishethaResultsService';
import { PrizeTier } from '../types/MatchingRule';
 
// ─── Types ────────────────────────────────────────────────────────────────────
 
export type ValidationStatus =
  | 'NOT_A_LOTTERY'
  | 'WRONG_LOTTERY_TYPE'
  | 'DRAW_TOO_FAR_FUTURE'
  | 'DRAW_PENDING'            // draw date ≤ 6 months, results not out yet
  | 'RESULTS_NOT_YET_PUBLISHED'
  | 'NO_WIN'
  | 'WIN';
 
export interface GovishethaTicket {
  lotteryName: string;         // "Govi Setha"
  drawNumber: string;          // "4297"
  drawDate: Date;
  barcode: string;             // "081042970312896"
  letter: string;              // "Z"
  numbers: number[];           // [39, 45, 56, 65]
}
 
export interface ValidationResult {
  status: ValidationStatus;
  ticket?: GovishethaTicket;
  prize?: PrizeTier;
  message: string;
  winningNumbers?: number[];
  winningLetter?: string;
}
 
// ─── Constants ────────────────────────────────────────────────────────────────
 
const SIX_MONTHS_MS = 6 * 30 * 24 * 60 * 60 * 1000; // approx 6 months
 
// ─── QR Parser ────────────────────────────────────────────────────────────────
 
/**
 * Parses the raw QR string from a Govisetha ticket.
 *
 * Example input:
 *   "Govi Setha\t4297\t2025/12/26\t081042970312896\tZ\t39\t45\t56\t65"
 * or space-separated.
 */
export function parseGovishethaQR(raw: string): GovishethaTicket | null {
  try {
    // Normalize: collapse tabs/multiple spaces into single tab
    const cleaned = raw.trim().replace(/\t/g, ' ').replace(/ {2,}/g, ' ');
    const parts = cleaned.split(' ');
 
    // "Govi Setha" is 2 words → parts[0]="Govi", parts[1]="Setha"
    // rest: draw#, date, barcode, letter, n1, n2, n3, n4 → 8 more items
    // total minimum = 10 parts
    if (parts.length < 10) return null;
 
    const lotteryName = `${parts[0]} ${parts[1]}`;   // "Govi Setha"
    const drawNumber  = parts[2];                     // "4297"
    const drawDateStr = parts[3];                     // "2025/12/26"
    const barcode     = parts[4];                     // "081042970312896"
    const letter      = parts[5].toUpperCase();       // "Z"
    const numbers     = [
      parseInt(parts[6], 10),                         // 39
      parseInt(parts[7], 10),                         // 45
      parseInt(parts[8], 10),                         // 56
      parseInt(parts[9], 10),                         // 65
    ];
 
    // Parse date "2025/12/26" → Date
    const [year, month, day] = drawDateStr.split('/').map(Number);
    const drawDate = new Date(year, month - 1, day, 23, 59, 59); // end of draw day
 
    if (isNaN(drawDate.getTime())) return null;
    if (numbers.some(isNaN)) return null;
 
    return { lotteryName, drawNumber, drawDate, barcode, letter, numbers };
  } catch {
    return null;
  }
}
 
// ─── Prize Matcher ────────────────────────────────────────────────────────────
 
/**
 * Compares ticket numbers/letter against winning numbers/letter,
 * then finds the best matching prize tier from Govisetha's rule set.
 *
 * Govisetha is non-positional: any 4 numbers from the winning set count.
 */
function matchPrize(
  ticket: GovishethaTicket,
  result: GovishethaDrawResult
): PrizeTier | null {
  const winSet = new Set(result.winning_numbers);
  const winLetter = result.winning_letter.toUpperCase();
 
  const matchedCount = ticket.numbers.filter(n => winSet.has(n)).length;
  const letterMatched = ticket.letter === winLetter;
 
  const govisetha = new Govisetha('tmp', ticket.drawNumber, ticket.drawDate);
  const { prizeTiers } = govisetha.getMatchingRule();
 
  // Find the best (highest) matching tier
  const matched = prizeTiers.find(
    tier =>
      tier.matchedNumbers === matchedCount &&
      tier.letterMatched === letterMatched
  );
 
  return matched ?? null;
}
 
// ─── Main Validator ───────────────────────────────────────────────────────────
 
export class GovishethaValidator {
  /**
   * Full validation pipeline for a raw QR string scanned from a Govisetha ticket.
   *
   * @param rawQR  The raw string decoded from the QR code.
   * @returns      A ValidationResult describing the outcome.
   */
  static async validate(rawQR: string): Promise<ValidationResult> {
 
    // ── Step 1: Parse the QR data ──────────────────────────────────────────────
    const ticket = parseGovishethaQR(rawQR);
 
    if (!ticket) {
      return {
        status: 'NOT_A_LOTTERY',
        message: '❌ Invalid QR code. This does not appear to be a Sri Lanka Lottery ticket.',
      };
    }
 
    // ── Step 2: Verify lottery type ────────────────────────────────────────────
    const normalizedName = ticket.lotteryName.toLowerCase().replace(/\s+/g, '');
    if (!normalizedName.includes('govisetha') && !normalizedName.includes('govisetha')) {
      // Accept both "Govi Setha" and "Govisetha"
      const isGovi = ['govisetha', 'govisetha', 'govi setha'].some(v =>
        ticket.lotteryName.toLowerCase().replace(/\s/g, '').includes(v.replace(/\s/g, ''))
      );
      if (!isGovi) {
        return {
          status: 'WRONG_LOTTERY_TYPE',
          ticket,
          message: `❌ This is a "${ticket.lotteryName}" ticket, not a Govisetha lottery ticket.`,
        };
      }
    }
 
    // ── Step 3: Date-based routing ─────────────────────────────────────────────
    const today = new Date();
    today.setHours(0, 0, 0, 0);
 
    const drawDay = new Date(ticket.drawDate);
    drawDay.setHours(0, 0, 0, 0);
 
    const isFutureDraw = drawDay > today;
    const msUntilDraw  = drawDay.getTime() - today.getTime();
 
    if (isFutureDraw) {
      // Future draw: check 6-month window
      if (msUntilDraw > SIX_MONTHS_MS) {
        return {
          status: 'DRAW_TOO_FAR_FUTURE',
          ticket,
          message:
            `❌ This ticket's draw date (${formatDate(ticket.drawDate)}) is more than 6 months away. ` +
            `Ticket validity cannot be confirmed.`,
        };
      }
 
      // Within 6 months → valid pending ticket
      return {
        status: 'DRAW_PENDING',
        ticket,
        message:
          `⏳ Draw not yet held. Your Govisetha #${ticket.drawNumber} draw is on ` +
          `${formatDate(ticket.drawDate)}. Check back after the draw for results!`,
      };
    }
 
    // ── Step 4: Draw has passed — fetch results from Supabase ─────────────────
    const result: GovishethaDrawResult | null = await fetchGovishethaResult(ticket.drawNumber);
 
    if (!result) {
      return {
        status: 'RESULTS_NOT_YET_PUBLISHED',
        ticket,
        message:
          `⏳ The draw for Govisetha #${ticket.drawNumber} (${formatDate(ticket.drawDate)}) ` +
          `has passed but results are not yet published. Please try again later.`,
      };
    }
 
    // ── Step 5: Compare ticket with winning numbers ────────────────────────────
    const prize = matchPrize(ticket, result);
 
    if (!prize) {
      return {
        status: 'NO_WIN',
        ticket,
        message: `😔 Better luck next time! Your ticket did not win in Govisetha #${ticket.drawNumber}.`,
        winningNumbers: result.winning_numbers,
        winningLetter: result.winning_letter,
      };
    }
 
    return {
      status: 'WIN',
      ticket,
      prize,
      message: `🎉 Congratulations! You won the ${prize.tierLabel} — ${prize.prizeDescription}!`,
      winningNumbers: result.winning_numbers,
      winningLetter: result.winning_letter,
    };
  }
}
 
// ─── Helpers ──────────────────────────────────────────────────────────────────
 
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
 