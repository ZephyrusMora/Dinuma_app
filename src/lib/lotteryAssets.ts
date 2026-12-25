const LOTTERY_IMAGES = {
  MAHAJANA_SAMPATHA: require('../../assets/images/mahajana-sampatha-logo.png'),
  GOVISETHA: require('../../assets/images/govisetha-logo.png'),
  DHANA_NIDHANAYA: require('../../assets/images/dhana-nidanaya-logo.png'),
  MEGA_POWER: require('../../assets/images/mega-power-logo.png'),
  NLB_JAYA: require('../../assets/images/nlb-jaya-logo.png'),
  SHANIDA: require('../../assets/images/shanida-logo.png'),
  LAGNA_WASANA: require('../../assets/images/lagna-wasana-logo.png'),
  ADA_KOTIPATHI: require('../../assets/images/ada-kotipathi-logo.png'),
  SUPER_BALL: require('../../assets/images/super-ball-logo.png'),
  KAPRUKA: require('../../assets/images/kapruka-logo.png'),
  SASIRI: require('../../assets/images/sasiri-logo.png'),
  SUPIRI_DHANA_SAMPATHA: require('../../assets/images/supiri-dhana-sampatha-logo.png'),
  JAYA_SAMPATHA: require('../../assets/images/jaya-sampatha-logo.png'),
  WAASI: require('../../assets/images/waasi-logo.png'),
} as const;

export function getLotteryLogo(lotteryKeyOrName: string) {
  const normalized = (lotteryKeyOrName || '')
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, '_');

  if (normalized in LOTTERY_IMAGES) {
    return LOTTERY_IMAGES[normalized as keyof typeof LOTTERY_IMAGES];
  }

  if (normalized.includes('MAHAJANA') || normalized.includes('මහජන')) {
    return LOTTERY_IMAGES.MAHAJANA_SAMPATHA;
  }
  if (normalized.includes('GOVI') || normalized.includes('ගොවි')) {
    return LOTTERY_IMAGES.GOVISETHA;
  }
  if (normalized.includes('SUPIRI') || normalized.includes('සුපිරි')) {
    return LOTTERY_IMAGES.SUPIRI_DHANA_SAMPATHA;
  }
  if (normalized.includes('DHANA') || normalized.includes('ධන')) {
    return LOTTERY_IMAGES.DHANA_NIDHANAYA;
  }
  if (normalized.includes('MEGA') || normalized.includes('මෙගා')) {
    return LOTTERY_IMAGES.MEGA_POWER;
  }
  if (normalized.includes('SHANIDA') || normalized.includes('ශනිදා')) {
    return LOTTERY_IMAGES.SHANIDA;
  }
  if (normalized.includes('LAGNA') || normalized.includes('ලග්න')) {
    return LOTTERY_IMAGES.LAGNA_WASANA;
  }
  if (normalized.includes('KOTIPATHI') || normalized.includes('කෝටිපති')) {
    return LOTTERY_IMAGES.ADA_KOTIPATHI;
  }
  if (normalized.includes('SUPER_BALL') || normalized.includes('සුපර්')) {
    return LOTTERY_IMAGES.SUPER_BALL;
  }
  if (normalized.includes('KAPRUKA') || normalized.includes('කප්රුක')) {
    return LOTTERY_IMAGES.KAPRUKA;
  }
  if (normalized.includes('SASIRI') || normalized.includes('සසිරි')) {
    return LOTTERY_IMAGES.SASIRI;
  }
  if (normalized.includes('JAYA_SAMPATHA') || normalized.includes('ජය_සම්පත')) {
    return LOTTERY_IMAGES.JAYA_SAMPATHA;
  }
  if (normalized.includes('WAASI') || normalized.includes('WASI') || normalized.includes('වාසි')) {
    return LOTTERY_IMAGES.WAASI;
  }

  return LOTTERY_IMAGES.NLB_JAYA;
}

export function getLotteryBoard(lotteryKeyOrName: string): 'NLB' | 'DLB' {
  const normalized = (lotteryKeyOrName || '')
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, '_');

  const dlbKeywords = [
    'SHANIDA',
    'ශනිදා',
    'LAGNA',
    'ලග්න',
    'KOTIPATHI',
    'කෝටිපති',
    'SUPER_BALL',
    'සුපර්',
    'KAPRUKA',
    'කප්රුක',
    'SASIRI',
    'සසිරි',
    'SUPIRI',
    'සුපිරි',
    'JAYA_SAMPATHA',
    'ජය_සම්පත',
    'WAASI',
    'WASI',
    'වාසි',
  ];

  return dlbKeywords.some((kw) => normalized.includes(kw)) ? 'DLB' : 'NLB';
}
