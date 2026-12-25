import { DLB_LOTTERY_TYPES, LotteryType } from "../enums/LotteryType";
import { LotteryBase } from "../models/LotteryBase";
import { DanaNidhanaya } from "../models/lotteries/DanaNidanaya";
import { DlbLottery } from "../models/lotteries/DlbLottery";
import { Govisetha } from "../models/lotteries/Govisetha";
import { MahajanaSampatha } from "../models/lotteries/MahaJanaSampatha";
import { MegaPower } from "../models/lotteries/Megapower";
import { NLBJaya } from "../models/lotteries/Nlbjaya";

export class LotteryFactory {
  public static createLottery(
    type: LotteryType,
    drawNumber: string,
    drawDate: Date,
  ): LotteryBase {
    if (DLB_LOTTERY_TYPES.has(type)) {
      return new DlbLottery(type, drawNumber, drawDate);
    }

    switch (type) {
      case LotteryType.GOVISETHA:
        return new Govisetha(type, drawNumber, drawDate);
      case LotteryType.NLB_JAYA:
        return new NLBJaya(type, drawNumber, drawDate);
      case LotteryType.DHANA_NIDHANAYA:
        return new DanaNidhanaya(type, drawNumber, drawDate);
      case LotteryType.MAHAJANA_SAMPATHA:
        return new MahajanaSampatha(type, drawNumber, drawDate);
      case LotteryType.MEGA_POWER:
        return new MegaPower(type, drawNumber, drawDate);
      default:
        throw new Error(
          `Lottery type ${type} is not yet supported for generic instantiation.`,
        );
    }
  }
}