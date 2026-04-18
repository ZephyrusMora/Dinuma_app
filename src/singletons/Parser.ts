import { LotteryType } from "../enums/LotteryType";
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
    // Format 1: YYYY/MM/DD (e.g. Mega Power, Govisetha, Dhana Nidhanaya etc.)
    const slashMatch = rawData.match(/(\d{4})\/(\d{2})\/(\d{2})/);
    if (slashMatch) {
      const year = parseInt(slashMatch[1], 10);
      const month = parseInt(slashMatch[2], 10);
      const day = parseInt(slashMatch[3], 10);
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
}
