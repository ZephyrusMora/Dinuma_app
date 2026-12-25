export enum LotteryType {
    // NLB Lotteries
    MAHAJANA_SAMPATHA = 'MAHAJANA_SAMPATHA',
    GOVISETHA = 'GOVISETHA',
    DHANA_NIDHANAYA = 'DHANA_NIDHANAYA',
    MEGA_POWER = 'MEGA_POWER',
    NLB_JAYA = 'NLB_JAYA',

    // DLB Lotteries
    SHANIDA = 'SHANIDA',
    LAGNA_WASANA = 'LAGNA_WASANA',
    SUPER_BALL = 'SUPER_BALL',
    ADA_KOTIPATHI = 'ADA_KOTIPATHI',
    KAPRUKA = 'KAPRUKA',
    SASIRI = 'SASIRI',
    SUPIRI_DHANA_SAMPATHA = 'SUPIRI_DHANA_SAMPATHA',
    JAYA_SAMPATHA = 'JAYA_SAMPATHA',
    WAASI = 'WAASI',
}

export const DLB_LOTTERY_TYPES = new Set<LotteryType>([
    LotteryType.SHANIDA,
    LotteryType.LAGNA_WASANA,
    LotteryType.SUPER_BALL,
    LotteryType.ADA_KOTIPATHI,
    LotteryType.KAPRUKA,
    LotteryType.SASIRI,
    LotteryType.SUPIRI_DHANA_SAMPATHA,
    LotteryType.JAYA_SAMPATHA,
    LotteryType.WAASI,
]);
