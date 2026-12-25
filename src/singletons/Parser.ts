import { DLB_LOTTERY_TYPES, LotteryType } from "../enums/LotteryType";
import { TicketStatus } from "../enums/TicketStatus";
import { Ticket } from "../models/Ticket";

export class Parser {
  private static instance: Parser | null = null;

  private static readonly CODE_MAP: Record<string, LotteryType> = {
    "0800": LotteryType.MAHAJANA_SAMPATHA,
    "0810": LotteryType.GOVISETHA,
    "0840": LotteryType.DHANA_NIDHANAYA,
    "0830": LotteryType.MEGA_POWER,
    "0870": LotteryType.NLB_JAYA,
  };

  private constructor() {}

  public static getInstance(): Parser {
    if (!Parser.instance) {
      Parser.instance = new Parser();
    }
    return Parser.instance;
  }

  public parse(rawData: string, userId: string): Ticket {
    if (this.isDlbTicket(rawData)) {
      return this.parseDlb(rawData, userId);
    }

    const type = this.detectType(rawData);
    const numbers = this.extractNumbers(rawData, type);
    const letter = this.extractLetter(rawData, type);
    const specialComponent = this.extractSpecialComponent(rawData, type);
    const drawNumber = this.extractDrawNumber(rawData);
    const drawDate = this.extractDrawDate(rawData);

    const barcodeMatch = rawData.match(/(?:\s|^)\d{15}(?:\s|$)/);
    const barcode = barcodeMatch
      ? barcodeMatch[0].trim()
      : Date.now().toString();

    return new Ticket(
      barcode,
      userId,
      type,
      drawNumber,
      drawDate,
      numbers,
      letter,
      specialComponent,
      rawData,
      new Date(),
      TicketStatus.PENDING,
      0,
    );
  }

  private detectType(rawData: string): LotteryType {
    const barcodeMatch = rawData.match(/(?:\s|^)\d{15}(?:\s|$)/);
    if (!barcodeMatch) {
      throw new Error(
        `Invalid QR data: no 15-digit barcode found in: ${rawData}`,
      );
    }

    const barcode = barcodeMatch[0].trim();
    const lotteryCode = barcode.substring(0, 4);
    const type = Parser.CODE_MAP[lotteryCode];

    if (!type) {
      throw new Error(`Unknown lottery code: ${lotteryCode}`);
    }

    return type;
  }

  private extractNumbers(rawData: string, type: LotteryType): string[] {
    let pattern: RegExp;

    switch (type) {
      case LotteryType.MAHAJANA_SAMPATHA:
        pattern = /\d{15}\s+[A-Za-z]\s+(\d)(\d)(\d)(\d)(\d)(\d)/;
        break;

      case LotteryType.NLB_JAYA:
        pattern = /\s+[A-Za-z]\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/;
        break;

      case LotteryType.MEGA_POWER:
        pattern = /\s+[A-Za-z]\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/;
        break;

      case LotteryType.GOVISETHA:
        pattern = /\s+[A-Za-z]\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/;
        break;

      case LotteryType.DHANA_NIDHANAYA:
        pattern = /\s+[A-Za-z]\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+[A-Za-z]/;
        break;

      default:
        pattern = /\s+[A-Za-z]\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/;
        break;
    }

    const match = rawData.match(pattern);
    if (!match) {
      throw new Error("Failed to extract numbers from QR data.");
    }

    return match.slice(1);
  }

  private extractLetter(rawData: string, type: LotteryType): string | null {
    let pattern: RegExp;

    switch (type) {
      case LotteryType.MAHAJANA_SAMPATHA:
        pattern = /\d{15}\s+([A-Za-z])\s+\d{6}/;
        break;

      case LotteryType.NLB_JAYA:
        pattern = /\s+([A-Za-z])\s+\d+\s+\d+\s+\d+\s+\d+/;
        break;

      case LotteryType.MEGA_POWER:
        pattern = /([A-Za-z])\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+/;
        break;

      case LotteryType.GOVISETHA:
      case LotteryType.DHANA_NIDHANAYA:
        pattern = /\s+([A-Za-z])\s+\d+\s+\d+\s+\d+\s+\d+/;
        break;
      default:
        pattern = /\s+([A-Za-z])\s+\d+\t/;
        break;
    }

    const match = rawData.match(pattern);
    return match ? match[1] : null;
  }

  private extractSpecialComponent(
    rawData: string,
    type: LotteryType,
  ): string | null {
    switch (type) {
      case LotteryType.MEGA_POWER: {
        const pattern = /[A-Za-z]\s+(\d+)\s+\d+\s+\d+\s+\d+\s+\d+/;
        const match = rawData.match(pattern);
        return match ? match[1] : null;
      }

      case LotteryType.DHANA_NIDHANAYA: {
        const pattern = /\d+\s+\d+\s+\d+\s+\d+\s+([A-Za-z])/;
        const match = rawData.match(pattern);
        return match ? match[1] : null;
      }

      default:
        return null;
    }
  }

  private extractDrawNumber(rawData: string): string {
    const barcodeMatch = rawData.match(/(?:\s|^)\d{15}(?:\s|$)/);
    console.log(barcodeMatch);
    if (!barcodeMatch) {
      throw new Error("Invalid QR data: no 15-digit barcode found.");
    }

    return barcodeMatch[0].trim().substring(4, 8);
  }

  private extractDrawDate(rawData: string): Date {
    // Format 1: YYYY/MM/DD or YYYY.MM.DD
    const ymdMatch = rawData.match(/(\d{4})[./](\d{2})[./](\d{2})/);
    if (ymdMatch) {
      const year = parseInt(ymdMatch[1], 10);
      const month = parseInt(ymdMatch[2], 10);
      const day = parseInt(ymdMatch[3], 10);
      return new Date(year, month - 1, day);
    }

    // Format 2: DD.MM.YYYY (e.g. Mahajana Sampatha)
    const dotMatch = rawData.match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (dotMatch) {
      const day = parseInt(dotMatch[1], 10);
      const month = parseInt(dotMatch[2], 10);
      const year = parseInt(dotMatch[3], 10);
      return new Date(year, month - 1, day);
    }

    throw new Error("Failed to extract draw date from QR data.");
  }

  private isDlbTicket(rawData: string): boolean {
    const lower = rawData.toLowerCase();
    if (lower.includes("dlb.lk")) {
      return true;
    }

    const upper = rawData.toUpperCase();
    const dlbKeywords = [
      "SHANIDA",
      "LAGNA WASANA",
      "SUPER BALL",
      "ADA KOTIPATHI",
      "KAPRUKA",
      "SASIRI",
      "SUPIRI DHANA SAMPATHA",
      "JAYA SAMPATHA",
      "WAASI",
      "WASI",
    ];
    if (dlbKeywords.some((kw) => upper.includes(kw))) {
      return true;
    }

    // Hyphenated DLB serial format (e.g. 0690-676755461-9-07)
    return /\d{3,5}\s*-\s*\d{6,12}\s*-\s*\d+\s*-\s*\d+/.test(rawData);
  }

  private parseDlb(rawData: string, userId: string): Ticket {
    const type = this.detectDlbType(rawData);
    const drawDate = this.extractDrawDate(rawData);
    const drawNumber = this.extractDlbDrawNumber(rawData);
    const barcode = this.extractDlbBarcode(rawData);
    const payload = this.extractDlbPayload(rawData);

    const { numbers, letter, specialComponent } = this.parseDlbPayload(
      payload,
      type,
    );

    return new Ticket(
      barcode,
      userId,
      type,
      drawNumber,
      drawDate,
      numbers,
      letter,
      specialComponent,
      rawData,
      new Date(),
      TicketStatus.PENDING,
      0,
    );
  }

  private detectDlbType(rawData: string): LotteryType {
    const upper = rawData.toUpperCase();

    if (upper.includes("LAGNA WASANA") || upper.includes("LAGNA")) {
      return LotteryType.LAGNA_WASANA;
    }
    if (upper.includes("ADA KOTIPATHI")) {
      return LotteryType.ADA_KOTIPATHI;
    }
    if (upper.includes("SUPIRI DHANA SAMPATHA")) {
      return LotteryType.SUPIRI_DHANA_SAMPATHA;
    }
    if (upper.includes("JAYA SAMPATHA")) {
      return LotteryType.JAYA_SAMPATHA;
    }
    if (upper.includes("SUPER BALL")) {
      return LotteryType.SUPER_BALL;
    }
    if (upper.includes("SHANIDA")) {
      return LotteryType.SHANIDA;
    }
    if (upper.includes("KAPRUKA")) {
      return LotteryType.KAPRUKA;
    }
    if (upper.includes("SASIRI")) {
      return LotteryType.SASIRI;
    }
    if (upper.includes("WAASI") || upper.includes("WASI")) {
      return LotteryType.WAASI;
    }

    // Some DLB tickets (e.g. Supiri Dhana Sampatha) omit the lottery name prefix
    const payload = this.extractDlbPayload(rawData).toUpperCase();
    if (/^[A-Z]\s+\d\s+\d\s+\d\s+\d\s+\d\s+\d(?:\s|$)/.test(payload)) {
      return LotteryType.SUPIRI_DHANA_SAMPATHA;
    }
    if (/^[A-Z]\s+\d\s+\d\s+\d\s+\d(?:\s|$)/.test(payload)) {
      return LotteryType.JAYA_SAMPATHA;
    }

    throw new Error(`Unknown DLB lottery format in QR data: ${rawData}`);
  }

  private extractDlbDrawNumber(rawData: string): string {
    const match = rawData.match(/(\d{3,5})\s*\d{4}[./]\d{2}[./]\d{2}/);
    if (!match) {
      throw new Error("Failed to extract DLB draw number from QR data.");
    }
    return String(parseInt(match[1], 10));
  }

  private extractDlbBarcode(rawData: string): string {
    const hyphenMatch = rawData.match(
      /\d{3,5}\s*-\s*\d{6,12}\s*-\s*\d+\s*-\s*\d+/,
    );
    if (hyphenMatch) {
      return hyphenMatch[0].replace(/\s+/g, "");
    }

    const longDigitMatch = rawData.match(/\d{15,16}/);
    if (longDigitMatch) {
      return longDigitMatch[0];
    }

    return Date.now().toString();
  }

  private extractDlbPayload(rawData: string): string {
    let cleaned = rawData
      .replace(/(?:https?:\/\/)?(?:www\.)?dlb\.lk/gi, "")
      .trim();

    // Strip everything up to and including the hyphenated serial or 16-digit serial
    const hyphenSerial = cleaned.match(
      /\d{3,5}\s*-\s*\d{6,12}\s*-\s*\d+\s*-\s*\d+\s*/,
    );
    if (hyphenSerial && hyphenSerial.index !== undefined) {
      return cleaned.slice(hyphenSerial.index + hyphenSerial[0].length).trim();
    }

    const dateSerial = cleaned.match(/\d{4}[./]\d{2}[./]\d{2}\s*\d{15,16}/);
    if (dateSerial && dateSerial.index !== undefined) {
      return cleaned.slice(dateSerial.index + dateSerial[0].length).trim();
    }

    return cleaned;
  }

  private parseDlbPayload(
    payload: string,
    type: LotteryType,
  ): {
    numbers: string[];
    letter: string | null;
    specialComponent: string | null;
  } {
    switch (type) {
      case LotteryType.KAPRUKA: {
        // Format A: 02 31 60 68 J 24 (4 numbers + letter + special_number)
        const mA = payload.match(
          /(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([A-Za-z])\s+(\d+)/,
        );
        if (mA) {
          return {
            numbers: [mA[1], mA[2], mA[3], mA[4]],
            letter: mA[5].toUpperCase(),
            specialComponent: String(parseInt(mA[6], 10)),
          };
        }

        // Format B: 19 23 44 56 40 M (4 numbers + special_number + letter)
        const mB = payload.match(
          /(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([A-Za-z])(?:\s|$)/,
        );
        if (mB) {
          return {
            numbers: [mB[1], mB[2], mB[3], mB[4]],
            letter: mB[6].toUpperCase(),
            specialComponent: String(parseInt(mB[5], 10)),
          };
        }

        throw new Error(`Failed to parse Kapruka numbers: ${payload}`);
      }

      case LotteryType.LAGNA_WASANA: {
        // Format: 17 37 56 62LIBRA  (or 17 37 56 62 LIBRA)
        const m = payload.match(
          /(\d+)\s+(\d+)\s+(\d+)\s+(\d{1,2})\s*([A-Za-z]+)/,
        );
        if (!m) {
          throw new Error(`Failed to parse Lagna Wasana numbers: ${payload}`);
        }
        return {
          numbers: [m[1], m[2], m[3], m[4]],
          letter: null,
          specialComponent: m[5].toUpperCase(),
        };
      }

      case LotteryType.WAASI: {
        // Format: M 23 44 01
        const m = payload.match(/([A-Za-z])\s+(\d+)\s+(\d+)\s+(\d+)/);
        if (!m) throw new Error(`Failed to parse Waasi numbers: ${payload}`);
        return {
          numbers: [m[2], m[3]],
          letter: m[1].toUpperCase(),
          specialComponent: String(parseInt(m[4], 10)),
        };
      }

      case LotteryType.SUPIRI_DHANA_SAMPATHA: {
        // Format: Q 9 6 6 2 7 5
        const m = payload.match(
          /([A-Za-z])\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)/,
        );
        if (!m) {
          throw new Error(
            `Failed to parse Supiri Dhana Sampatha numbers: ${payload}`,
          );
        }
        return {
          numbers: [m[2], m[3], m[4], m[5], m[6], m[7]],
          letter: m[1].toUpperCase(),
          specialComponent: null,
        };
      }

      case LotteryType.JAYA_SAMPATHA: {
        // Format: Y 2 7 8 0
        const m = payload.match(/([A-Za-z])\s+(\d)\s+(\d)\s+(\d)\s+(\d)/);
        if (!m) {
          throw new Error(`Failed to parse Jaya Sampatha numbers: ${payload}`);
        }
        return {
          numbers: [m[2], m[3], m[4], m[5]],
          letter: m[1].toUpperCase(),
          specialComponent: null,
        };
      }

      case LotteryType.SASIRI: {
        // Format: 14 19 20
        const m = payload.match(/(\d+)\s+(\d+)\s+(\d+)/);
        if (!m) throw new Error(`Failed to parse Sasiri numbers: ${payload}`);
        return {
          numbers: [m[1], m[2], m[3]],
          letter: null,
          specialComponent: null,
        };
      }

      case LotteryType.SHANIDA: {
        // Format: F 01 03 07 58 70066 (letter + 4 numbers + optional 5-digit special draw number)
        const m = payload.match(
          /([A-Za-z])\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)(?:\s+(\d+))?/,
        );
        if (!m) {
          throw new Error(`Failed to parse Shanida numbers: ${payload}`);
        }
        return {
          numbers: [m[2], m[3], m[4], m[5]],
          letter: m[1].toUpperCase(),
          specialComponent: m[6] ?? null,
        };
      }

      case LotteryType.SUPER_BALL:
      case LotteryType.ADA_KOTIPATHI:
      default: {
        // Format: Y 24 27 31 47 [extra special draw numbers ignored]
        const m = payload.match(/([A-Za-z])\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/);
        if (!m) {
          throw new Error(`Failed to parse ${type} numbers: ${payload}`);
        }
        return {
          numbers: [m[2], m[3], m[4], m[5]],
          letter: m[1].toUpperCase(),
          specialComponent: null,
        };
      }
    }
  }
}
