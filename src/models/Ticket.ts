import { LotteryType } from "../enums/LotteryType";
import { TicketStatus } from "../enums/TicketStatus";

export class Ticket {
  private id: string;
  private userId: string;
  private lotteryType: LotteryType;
  private drawNumber: string;
  private drawDate: Date;
  private scannedNumbers: string[];
  private scannedLetter: string | null;
  private scannedSpecialComponent: string | null;
  private rawQRData: string;
  private scannedAt: Date;
  private status: TicketStatus;
  private winAmount: number;

  constructor(
    id: string,
    userId: string,
    lotteryType: LotteryType,
    drawNumber: string,
    drawDate: Date,
    scannedNumbers: string[],
    scannedLetter: string | null,
    scannedSpecialComponent: string | null,
    rawQRData: string,
    scannedAt: Date = new Date(),
    status: TicketStatus = TicketStatus.PENDING,
    winAmount: number = 0,
  ) {
    this.id = id;
    this.userId = userId;
    this.lotteryType = lotteryType;
    this.drawNumber = drawNumber;
    this.drawDate = drawDate;
    this.scannedNumbers = scannedNumbers;
    this.scannedLetter = scannedLetter;
    this.scannedSpecialComponent = scannedSpecialComponent;
    this.rawQRData = rawQRData;
    this.scannedAt = scannedAt;
    this.status = status;
    this.winAmount = winAmount;
  }

  public getId(): string {
    return this.id;
  }

  public getLotteryType(): LotteryType {
    return this.lotteryType;
  }

  public getDrawNumber(): string {
    return this.drawNumber;
  }

  public getDrawDate(): Date {
    return this.drawDate;
  }

  public getScannedNumbers(): string[] {
    return [...this.scannedNumbers];
  }

  public getRawQRData(): string {
    return this.rawQRData;
  }

  public getScannedLetter(): string | null {
    return this.scannedLetter;
  }

  public getScannedSpecialComponent(): string | null {
    return this.scannedSpecialComponent;
  }

  public getStatus(): TicketStatus {
    return this.status;
  }

  public getWinAmount(): number {
    return this.winAmount;
  }

  public getScannedAt(): Date {
    return this.scannedAt;
  }

  public markAsChecked(status: TicketStatus, amount: number): void {
    this.status = status;
    this.winAmount = amount;
  }

  public toMap(): object {
    return {
      id: this.id,
      userId: this.userId,
      lotteryType: this.lotteryType,
      drawNumber: this.drawNumber,
      drawDate: this.drawDate.toISOString(),
      scannedNumbers: this.scannedNumbers,
      scannedLetter: this.scannedLetter,
      scannedSpecialComponent: this.scannedSpecialComponent,
      rawQRData: this.rawQRData,
      scannedAt: this.scannedAt.toISOString(),
      status: this.status,
      winAmount: this.winAmount,
    };
  }

  public static fromMap(data: any): Ticket {
    return new Ticket(
      data.id,
      data.userId,
      data.lotteryType as LotteryType,
      data.drawNumber.toString(),
      new Date(data.drawDate),
      data.scannedNumbers,
      data.scannedLetter ?? null,
      data.scannedSpecialComponent ?? null,
      data.rawQRData,
      new Date(data.scannedAt),
      data.status as TicketStatus,
      data.winAmount ?? 0,
    );
  }
}
