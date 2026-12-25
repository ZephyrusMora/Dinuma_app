import { LotteryType } from '../../enums/LotteryType';
import { MatchingRule, PrizeTier } from '../../types/MatchingRule';
import { LotteryBase } from '../LotteryBase';

interface DlbConfig {
  name: string;
  totalNumbers: number;
  hasLetter: boolean;
  hasSpecialComponent: boolean;
  positional: boolean;
  letterOnlyPrize: number;
  prizeTiers: PrizeTier[];
}

const STANDARD_4_NUMBER_TIERS: PrizeTier[] = [
  { matchedNumbers: 4, letterMatched: true, specialComponentMatched: false, prizeAmount: 20_000_000, prizeType: 'CASH', prizeDescription: 'Super Prize', tierLabel: 'Super Prize' },
  { matchedNumbers: 4, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_000_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000,000.00', tierLabel: '1st Prize' },
  { matchedNumbers: 3, letterMatched: true, specialComponentMatched: false, prizeAmount: 100_000, prizeType: 'CASH', prizeDescription: 'Rs. 100,000.00', tierLabel: '2nd Prize' },
  { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000.00', tierLabel: '3rd Prize' },
  { matchedNumbers: 2, letterMatched: true, specialComponentMatched: false, prizeAmount: 1_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000.00', tierLabel: '4th Prize' },
  { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '5th Prize' },
  { matchedNumbers: 1, letterMatched: true, specialComponentMatched: false, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '6th Prize' },
  { matchedNumbers: 1, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '7th Prize' },
  { matchedNumbers: 0, letterMatched: true, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '8th Prize' },
];

const DLB_CONFIG_MAP: Record<string, DlbConfig> = {
  [LotteryType.SHANIDA]: {
    name: 'Shanida',
    totalNumbers: 4,
    hasLetter: true,
    hasSpecialComponent: false,
    positional: false,
    letterOnlyPrize: 40,
    prizeTiers: STANDARD_4_NUMBER_TIERS,
  },
  [LotteryType.ADA_KOTIPATHI]: {
    name: 'Ada Kotipathi',
    totalNumbers: 4,
    hasLetter: true,
    hasSpecialComponent: false,
    positional: false,
    letterOnlyPrize: 40,
    prizeTiers: STANDARD_4_NUMBER_TIERS,
  },
  [LotteryType.SUPER_BALL]: {
    name: 'Super Ball',
    totalNumbers: 4,
    hasLetter: true,
    hasSpecialComponent: false,
    positional: false,
    letterOnlyPrize: 40,
    prizeTiers: STANDARD_4_NUMBER_TIERS,
  },
  [LotteryType.LAGNA_WASANA]: {
    name: 'Lagna Wasana',
    totalNumbers: 4,
    hasLetter: false,
    hasSpecialComponent: true,
    positional: false,
    letterOnlyPrize: 0,
    prizeTiers: [
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: true, prizeAmount: 2_000_000, prizeType: 'CASH', prizeDescription: 'Super Prize', tierLabel: 'Super Prize' },
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: false, prizeAmount: 1_000_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: true, prizeAmount: 50_000, prizeType: 'CASH', prizeDescription: 'Rs. 50,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000.00', tierLabel: '3rd Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: true, prizeAmount: 1_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000.00', tierLabel: '4th Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '5th Prize' },
      { matchedNumbers: 1, letterMatched: false, specialComponentMatched: true, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '6th Prize' },
      { matchedNumbers: 1, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '7th Prize' },
      { matchedNumbers: 0, letterMatched: false, specialComponentMatched: true, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '8th Prize' },
    ],
  },
  [LotteryType.KAPRUKA]: {
    name: 'Kapruka',
    totalNumbers: 4,
    hasLetter: true,
    hasSpecialComponent: true,
    positional: false,
    letterOnlyPrize: 40,
    prizeTiers: [
      { matchedNumbers: 4, letterMatched: true, specialComponentMatched: true, prizeAmount: 50_000_000, prizeType: 'CASH', prizeDescription: 'Super Jackpot', tierLabel: 'Super Jackpot' },
      { matchedNumbers: 4, letterMatched: true, specialComponentMatched: false, prizeAmount: 2_000_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: true, prizeAmount: 1_000_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: false, prizeAmount: 250_000, prizeType: 'CASH', prizeDescription: 'Rs. 250,000.00', tierLabel: '3rd Prize' },
      { matchedNumbers: 3, letterMatched: true, specialComponentMatched: false, prizeAmount: 50_000, prizeType: 'CASH', prizeDescription: 'Rs. 50,000.00', tierLabel: '4th Prize' },
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000.00', tierLabel: '5th Prize' },
      { matchedNumbers: 2, letterMatched: true, specialComponentMatched: false, prizeAmount: 1_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000.00', tierLabel: '6th Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '7th Prize' },
      { matchedNumbers: 1, letterMatched: true, specialComponentMatched: false, prizeAmount: 100, prizeType: 'CASH', prizeDescription: 'Rs. 100.00', tierLabel: '8th Prize' },
      { matchedNumbers: 1, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '9th Prize' },
      { matchedNumbers: 0, letterMatched: true, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '10th Prize' },
    ],
  },
  [LotteryType.SASIRI]: {
    name: 'Sasiri',
    totalNumbers: 3,
    hasLetter: false,
    hasSpecialComponent: false,
    positional: false,
    letterOnlyPrize: 0,
    prizeTiers: [
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 200_000, prizeType: 'CASH', prizeDescription: 'Rs. 200,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 1_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 1, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '3rd Prize' },
    ],
  },
  [LotteryType.SUPIRI_DHANA_SAMPATHA]: {
    name: 'Supiri Dhana Sampatha',
    totalNumbers: 6,
    hasLetter: true,
    hasSpecialComponent: false,
    positional: true,
    letterOnlyPrize: 40,
    prizeTiers: [
      { matchedNumbers: 6, letterMatched: true, specialComponentMatched: false, prizeAmount: 50_000_000, prizeType: 'CASH', prizeDescription: 'Super Prize', tierLabel: 'Super Prize' },
      { matchedNumbers: 6, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_500_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,500,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 5, letterMatched: true, specialComponentMatched: false, prizeAmount: 250_000, prizeType: 'CASH', prizeDescription: 'Rs. 250,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 5, letterMatched: false, specialComponentMatched: false, prizeAmount: 10_000, prizeType: 'CASH', prizeDescription: 'Rs. 10,000.00', tierLabel: '3rd Prize' },
      { matchedNumbers: 4, letterMatched: true, specialComponentMatched: false, prizeAmount: 2_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000.00', tierLabel: '4th Prize' },
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: false, prizeAmount: 200, prizeType: 'CASH', prizeDescription: 'Rs. 200.00', tierLabel: '5th Prize' },
      { matchedNumbers: 3, letterMatched: true, specialComponentMatched: false, prizeAmount: 200, prizeType: 'CASH', prizeDescription: 'Rs. 200.00', tierLabel: '6th Prize' },
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 60, prizeType: 'CASH', prizeDescription: 'Rs. 60.00', tierLabel: '7th Prize' },
      { matchedNumbers: 2, letterMatched: true, specialComponentMatched: false, prizeAmount: 60, prizeType: 'CASH', prizeDescription: 'Rs. 60.00', tierLabel: '8th Prize' },
      { matchedNumbers: 0, letterMatched: true, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '9th Prize' },
    ],
  },
  [LotteryType.JAYA_SAMPATHA]: {
    name: 'Jaya Sampatha',
    totalNumbers: 4,
    hasLetter: true,
    hasSpecialComponent: false,
    positional: true,
    letterOnlyPrize: 40,
    prizeTiers: [
      { matchedNumbers: 4, letterMatched: true, specialComponentMatched: false, prizeAmount: 2_000_000, prizeType: 'CASH', prizeDescription: 'Super Prize', tierLabel: 'Super Prize' },
      { matchedNumbers: 4, letterMatched: false, specialComponentMatched: false, prizeAmount: 200_000, prizeType: 'CASH', prizeDescription: 'Rs. 200,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 3, letterMatched: true, specialComponentMatched: false, prizeAmount: 20_000, prizeType: 'CASH', prizeDescription: 'Rs. 20,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 3, letterMatched: false, specialComponentMatched: false, prizeAmount: 2_000, prizeType: 'CASH', prizeDescription: 'Rs. 2,000.00', tierLabel: '3rd Prize' },
      { matchedNumbers: 2, letterMatched: true, specialComponentMatched: false, prizeAmount: 200, prizeType: 'CASH', prizeDescription: 'Rs. 200.00', tierLabel: '4th Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '5th Prize' },
      { matchedNumbers: 0, letterMatched: true, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '6th Prize' },
    ],
  },
  [LotteryType.WAASI]: {
    name: 'Waasi',
    totalNumbers: 2,
    hasLetter: true,
    hasSpecialComponent: true,
    positional: false,
    letterOnlyPrize: 40,
    prizeTiers: [
      { matchedNumbers: 2, letterMatched: true, specialComponentMatched: true, prizeAmount: 20_000_000, prizeType: 'CASH', prizeDescription: 'Super Prize', tierLabel: 'Super Prize' },
      { matchedNumbers: 2, letterMatched: true, specialComponentMatched: false, prizeAmount: 1_000_000, prizeType: 'CASH', prizeDescription: 'Rs. 1,000,000.00', tierLabel: '1st Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: true, prizeAmount: 100_000, prizeType: 'CASH', prizeDescription: 'Rs. 100,000.00', tierLabel: '2nd Prize' },
      { matchedNumbers: 2, letterMatched: false, specialComponentMatched: false, prizeAmount: 10_000, prizeType: 'CASH', prizeDescription: 'Rs. 10,000.00', tierLabel: '3rd Prize' },
      { matchedNumbers: 1, letterMatched: true, specialComponentMatched: false, prizeAmount: 200, prizeType: 'CASH', prizeDescription: 'Rs. 200.00', tierLabel: '4th Prize' },
      { matchedNumbers: 1, letterMatched: false, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '5th Prize' },
      { matchedNumbers: 0, letterMatched: true, specialComponentMatched: false, prizeAmount: 40, prizeType: 'CASH', prizeDescription: 'Rs. 40.00', tierLabel: '6th Prize' },
    ],
  },
};

export class DlbLottery extends LotteryBase {
  private config: DlbConfig;

  constructor(type: LotteryType, drawNumber: string, drawDate: Date) {
    const cfg = DLB_CONFIG_MAP[type];
    if (!cfg) {
      throw new Error(`Unsupported DLB lottery type: ${type}`);
    }
    super(type, cfg.name, drawNumber, drawDate);
    this.config = cfg;
  }

  public getMatchingRule(): MatchingRule {
    return {
      totalNumbers: this.config.totalNumbers,
      hasLetter: this.config.hasLetter,
      hasSpecialComponent: this.config.hasSpecialComponent,
      positional: this.config.positional,
      prizeTiers: this.config.prizeTiers,
      letterOnlyPrize: this.config.letterOnlyPrize,
    };
  }

  public getTotalNumbers(): number {
    return this.config.totalNumbers;
  }

  public hasSpecialComponent(): boolean {
    return this.config.hasSpecialComponent;
  }
}
