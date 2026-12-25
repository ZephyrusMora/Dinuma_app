import { Alert } from "react-native";
import { DLB_LOTTERY_TYPES } from "../enums/LotteryType";
import { TicketStatus } from "../enums/TicketStatus";
import { LotteryFactory } from "../factories/LotteryFactory";
import { Ticket } from "../models/Ticket";
import { MatchingRule } from "../types/MatchingRule";
import { LotteryManager } from "./LotteryManager";

export class Validator {
  private static instance: Validator | null = null;
  private lotteryManager: LotteryManager;

  private constructor() {
    this.lotteryManager = LotteryManager.getInstance();
  }

  public static getInstance(): Validator {
    if (!Validator.instance) {
      Validator.instance = new Validator();
    }
    return Validator.instance;
  }

  public async validate(ticket: Ticket): Promise<void> {
    // Scenario 1: Invalid QR (NLB tickets require 15-digit barcode; DLB tickets have www.dlb.lk)
    const rawData = ticket.getRawQRData();
    const isDlb =
      DLB_LOTTERY_TYPES.has(ticket.getLotteryType()) ||
      rawData.toLowerCase().includes("www.dlb.lk");
    const barcodeMatch = rawData.match(/\d{15}/);
    if (!isDlb && !barcodeMatch) {
      console.log("Validator: Scenario 1 - Invalid QR. No 15 digit barcode.");
      throw new Error(
        "Invalid lottery ticket: Does not contain a valid 15-digit barcode.",
      );
    }

    // Scenario 2: Check expiration using the draw date from the ticket
    const drawDate = ticket.getDrawDate();
    const now = new Date();
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    console.log(`Validator: Draw Date from ticket: ${drawDate.toString()}`);
    console.log(`Validator: Current Time (now): ${now.toString()}`);
    console.log(`Validator: Six Months Ago Time: ${sixMonthsAgo.toString()}`);

    if (drawDate < sixMonthsAgo) {
      console.log("Validator: Scenario 2 - Expired. Draw date is > 6 months.");
      Alert.alert(
        "Ticket Expired",
        "This lottery ticket has expired (the draw date is older than 6 months).",
      );
      throw new Error("EXPIRED_TICKET");
    }

    const drawData = await this.lotteryManager.getDrawData(
      ticket.getLotteryType(),
      ticket.getDrawNumber(),
    );

    if (!drawData) {
      // If the draw is not yet in the DB at all, assume it's due
      console.log("Validator: Scenario 4 - Draw Due. (null from DB)");
      await this.lotteryManager.handleNewScan(ticket);
      return;
    }

    console.log(
      "Validator: Raw drawData retrieved from DB:",
      JSON.stringify(drawData),
    );

    // Use the draw date from the ticket to determine draw timing
    const pad = (n: number) => n.toString().padStart(2, "0");
    // Define draw happening at exactly 10:00 PM (22:00) Sri Lanka Time (UTC+05:30)
    const formattedDateString = `${drawDate.getFullYear()}-${pad(drawDate.getMonth() + 1)}-${pad(drawDate.getDate())}T22:00:00+05:30`;
    const drawHappenedAt = new Date(formattedDateString);

    console.log(`Validator: Formatted Date String: ${formattedDateString}`);
    console.log(
      `Validator: Parsed drawHappenedAt Date: ${drawHappenedAt.toString()}`,
    );

    // 2 - if not check whether the draw has happened by comparing the draw date with todays date.
    // Assuming the draw results are fully out and checkable EXACTLY at 10:00 PM LK time.
    if (drawHappenedAt > now) {
      // 3 - if the draw is due run the normal flow of saving it in db for later checking.
      console.log(
        "Validator: Scenario 4 - Draw Due. Time is before 10PM LK on drawDate.",
      );
      await this.lotteryManager.handleNewScan(ticket);
      return;
    }

    console.log("Validator: Scenario 3 - In-place result active!");

    // 4 - if the draw has happened, run the in place result.
    const lotteryLogic = LotteryFactory.createLottery(
      ticket.getLotteryType(),
      ticket.getDrawNumber().toString(),
      drawHappenedAt,
    );
    const rule = lotteryLogic.getMatchingRule();

    const scannedNumbers = ticket.getScannedNumbers().map((n) => parseInt(n));
    const scannedLetter = ticket.getScannedLetter();
    const scannedSpecialComponent = ticket.getScannedSpecialComponent();

    const winningNumbers: number[] = drawData.numbers || [];
    const winningLetter: string | null = drawData.letter || null;
    const winningSpecialComponent: string | null =
      drawData.winning_special_component ||
      drawData.special_symbol ||
      (drawData.special_number !== null && drawData.special_number !== undefined
        ? String(drawData.special_number)
        : null);

    const { matchedCount, isLetterMatched, isSpecialMatched } =
      this.calculateMatches(
        rule,
        scannedNumbers,
        scannedLetter,
        scannedSpecialComponent,
        winningNumbers,
        winningLetter,
        winningSpecialComponent,
      );

    const winAmount = this.calculatePrize(
      rule,
      matchedCount,
      isLetterMatched,
      isSpecialMatched,
    );

    if (winAmount > 0) {
      ticket.markAsChecked(TicketStatus.WIN, winAmount);
    } else {
      ticket.markAsChecked(TicketStatus.NO_WIN, 0);
    }

    // Add ticket table entry after checking
    await this.lotteryManager.handleNewScan(ticket);
  }

  private calculateMatches(
    rule: MatchingRule,
    scannedNumbers: number[],
    scannedLetter: string | null,
    scannedSpecialComponent: string | null,
    winningNumbers: number[],
    winningLetter: string | null,
    winningSpecialComponent: string | null,
  ) {
    let matchedCount = 0;

    if (rule.positional) {
      for (let i = 0; i < rule.totalNumbers; i++) {
        if (scannedNumbers[i] === winningNumbers[i]) {
          matchedCount++;
        }
      }
    } else {
      const unmatchedWinning = [...winningNumbers];
      for (const num of scannedNumbers) {
        const idx = unmatchedWinning.indexOf(num);
        if (idx !== -1) {
          matchedCount++;
          unmatchedWinning.splice(idx, 1);
        }
      }
    }

    const normScannedLetter = scannedLetter?.trim().toUpperCase() || null;
    const normWinningLetter = winningLetter?.trim().toUpperCase() || null;

    const isLetterMatched =
      rule.hasLetter &&
      normScannedLetter !== null &&
      normWinningLetter !== null &&
      normScannedLetter === normWinningLetter;
    const isSpecialMatched =
      rule.hasSpecialComponent &&
      this.specialComponentsMatch(scannedSpecialComponent, winningSpecialComponent);

    return { matchedCount, isLetterMatched, isSpecialMatched };
  }

  private specialComponentsMatch(
    scanned: string | null,
    winning: string | null,
  ): boolean {
    if (!scanned || !winning) return false;
    const s = scanned.trim().toUpperCase();
    const w = winning.trim().toUpperCase();
    if (s === w) return true;

    // Numeric special component comparison (e.g. "01" vs "1")
    if (/^\d+$/.test(s) && /^\d+$/.test(w)) {
      return parseInt(s, 10) === parseInt(w, 10);
    }

    // Lagna Wasana Zodiac aliases (English QR vs Sinhala/mixed DB values)
    const ZODIAC_GROUPS: string[][] = [
      ["ARIES", "MESHA"],
      ["TAURUS", "VRISHABHA", "WRUSHABHA"],
      ["GEMINI", "MITHUNA"],
      ["CANCER", "KATAKA"],
      ["LEO", "SINHA"],
      ["VIRGO", "KANYA"],
      ["LIBRA", "THULA"],
      ["SCORPIO", "VRISHCHIKA", "VUSHCHIKA", "WRISHCHIKA"],
      ["SAGITTARIUS", "DHANU"],
      ["CAPRICORN", "MAKARA"],
      ["AQUARIUS", "KUMBHA"],
      ["PISCES", "MEENA"],
    ];

    for (const group of ZODIAC_GROUPS) {
      const sInGroup = group.some((alias) => s.includes(alias));
      const wInGroup = group.some((alias) => w.includes(alias));
      if (sInGroup && wInGroup) return true;
    }

    return false;
  }

  private calculatePrize(
    rule: MatchingRule,
    matchedCount: number,
    isLetterMatched: boolean,
    isSpecialMatched: boolean,
  ): number {
    // Iterate through prize tiers and find highest match
    for (const tier of rule.prizeTiers) {
      const numberReqMet = tier.matchedNumbers === matchedCount;
      const letterReqMet = rule.hasLetter
        ? tier.letterMatched === isLetterMatched
        : true;
      const specialReqMet = rule.hasSpecialComponent
        ? tier.specialComponentMatched === isSpecialMatched
        : true;

      if (numberReqMet && letterReqMet && specialReqMet) {
        return tier.prizeAmount;
      }
    }

    // Fallback for letter only prize
    if (
      rule.hasLetter &&
      isLetterMatched &&
      matchedCount === 0 &&
      !isSpecialMatched
    ) {
      return rule.letterOnlyPrize;
    }

    return 0;
  }
}
