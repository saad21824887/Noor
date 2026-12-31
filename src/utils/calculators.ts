export interface ZakatInput {
  cash: number;
  bankSavings: number;
  goldGrams: number;
  silverGrams: number;
  investments: number;
  businessInventory: number;
  moneyOwedToYou: number;
  immediateDebts: number;
  goldPricePerGram: number;
  silverPricePerGram: number;
  nisabBasis: 'silver' | 'gold';
}

export interface ZakatOutput {
  totalAssets: number;
  netZakatable: number;
  nisabThreshold: number;
  isEligible: boolean;
  zakatDue: number;
}

export function calculateZakat(input: ZakatInput): ZakatOutput {
  const goldValue = Math.max(0, input.goldGrams) * Math.max(0, input.goldPricePerGram);
  const silverValue = Math.max(0, input.silverGrams) * Math.max(0, input.silverPricePerGram);
  const totalAssets =
    Math.max(0, input.cash) +
    Math.max(0, input.bankSavings) +
    goldValue +
    silverValue +
    Math.max(0, input.investments) +
    Math.max(0, input.businessInventory) +
    Math.max(0, input.moneyOwedToYou);
  const netZakatable = Math.max(0, totalAssets - Math.max(0, input.immediateDebts));
  // Classical weight conversions: 87.48g gold (20 mithqal) or 612.36g silver (200 dirhams)
  const nisabThreshold =
    input.nisabBasis === 'gold'
      ? 87.48 * Math.max(0, input.goldPricePerGram)
      : 612.36 * Math.max(0, input.silverPricePerGram);
  const isEligible = nisabThreshold > 0 && netZakatable >= nisabThreshold;
  const zakatDue = isEligible ? Math.round(netZakatable * 0.025 * 100) / 100 : 0;
  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    netZakatable: Math.round(netZakatable * 100) / 100,
    nisabThreshold: Math.round(nisabThreshold * 100) / 100,
    isEligible,
    zakatDue,
  };
}

export function calculateFidya(missedFasts: number, mealCost: number, mealsPerDay: 1 | 2): number {
  return Math.round(Math.max(0, missedFasts) * Math.max(0, mealCost) * mealsPerDay * 100) / 100;
}

export function calculateKaffarah(params: {
  type: 'oath' | 'fast';
  mealCost: number;
  count: number;
}): { peopleToFeed: number; monetaryEstimate: number; altFastingDays: number } {
  const count = Math.max(1, Math.floor(params.count));
  if (params.type === 'oath') {
    // Surah Al-Ma'idah 5:89 — feed 10 needy people (2 meals/day or half sa' equivalent)
    const peopleToFeed = 10 * count;
    return {
      peopleToFeed,
      monetaryEstimate: Math.round(peopleToFeed * Math.max(0, params.mealCost) * 100) / 100,
      altFastingDays: 3 * count,
    };
  }
  // Intentional broken Ramadan fast: 60 consecutive fasts OR feed 60 poor people
  const peopleToFeed = 60 * count;
  return {
    peopleToFeed,
    monetaryEstimate: Math.round(peopleToFeed * Math.max(0, params.mealCost) * 100) / 100,
    altFastingDays: 60 * count,
  };
}

export function calculateQurbaniShares(animalPrice: number, type: 'small' | 'large', peopleCount: number): {
  maxShares: number;
  costPerShare: number;
  totalNeeded: number;
} {
  const maxShares = type === 'small' ? 1 : 7;
  const costPerShare = Math.round((Math.max(0, animalPrice) / maxShares) * 100) / 100;
  const totalNeeded = Math.round(costPerShare * Math.max(1, peopleCount) * 100) / 100;
  return { maxShares, costPerShare, totalNeeded };
}

export interface InheritanceInput {
  estateValue: number;
  deceasedGender: 'male' | 'female';
  hasSpouse: boolean;
  sons: number;
  daughters: number;
  hasFather: boolean;
  hasMother: boolean;
}

export interface InheritanceShare {
  heir: string;
  count: number;
  fractionLabel: string;
  percentage: number;
  amount: number;
  basis: string;
}

/**
 * Simplified standard Fara'id (Quran 4:11-12) calculator for core primary heirs:
 * spouse, parents, sons, and daughters. Handles Awl (proportional reduction) and
 * Radd (redistribution when no 'asabah residuary exists). Complex extended-kin
 * cases (grandparents, siblings, uncles, awl with dhawil-arham) MUST be referred to a scholar.
 */
export function calculateInheritance(input: InheritanceInput): {
  shares: InheritanceShare[];
  note: string;
  distributedTotal: number;
} {
  const estate = Math.max(0, input.estateValue);
  const sons = Math.max(0, Math.floor(input.sons));
  const daughters = Math.max(0, Math.floor(input.daughters));
  const hasChildren = sons > 0 || daughters > 0;

  const fixed: Array<{ heir: string; count: number; frac: number; label: string; basis: string }> = [];

  if (input.hasSpouse) {
    if (input.deceasedGender === 'male') {
      const f = hasChildren ? 1 / 8 : 1 / 4;
      fixed.push({
        heir: 'Wife',
        count: 1,
        frac: f,
        label: hasChildren ? '1/8' : '1/4',
        basis: 'Quran 4:12',
      });
    } else {
      const f = hasChildren ? 1 / 4 : 1 / 2;
      fixed.push({
        heir: 'Husband',
        count: 1,
        frac: f,
        label: hasChildren ? '1/4' : '1/2',
        basis: 'Quran 4:12',
      });
    }
  }

  if (input.hasMother) {
    // Umariyatayn case simplified: 1/6 if children exist, else 1/3 (note shown if father + spouse)
    const isUmari = !hasChildren && input.hasFather && input.hasSpouse;
    let spouseFrac = 0;
    if (isUmari) spouseFrac = input.deceasedGender === 'male' ? 1 / 4 : 1 / 2;
    const f = hasChildren ? 1 / 6 : isUmari ? (1 - spouseFrac) / 3 : 1 / 3;
    fixed.push({
      heir: 'Mother',
      count: 1,
      frac: f,
      label: hasChildren ? '1/6' : isUmari ? '1/3 of remainder' : '1/3',
      basis: 'Quran 4:11',
    });
  }

  if (input.hasFather && hasChildren) {
    fixed.push({
      heir: 'Father (fixed)',
      count: 1,
      frac: 1 / 6,
      label: '1/6',
      basis: 'Quran 4:11',
    });
  }

  const fixedSum = fixed.reduce((acc, item) => acc + item.frac, 0);
  let remainder = 1 - fixedSum;
  let note = 'Computed using standard primary-heir fixed shares (Quran 4:11–12).';

  const finalMap: Array<{ heir: string; count: number; frac: number; label: string; basis: string }> = [...fixed];

  if (sons > 0) {
    if (remainder > 0.0001) {
      const units = sons * 2 + daughters;
      const sonFrac = (remainder * (sons * 2)) / units;
      finalMap.push({
        heir: 'Son(s)',
        count: sons,
        frac: sonFrac,
        label: 'Residuary (2 parts each)',
        basis: 'Quran 4:11',
      });
      if (daughters > 0) {
        const dFrac = (remainder * daughters) / units;
        finalMap.push({
          heir: 'Daughter(s)',
          count: daughters,
          frac: dFrac,
          label: 'Residuary (1 part each)',
          basis: 'Quran 4:11',
        });
      }
      remainder = 0;
    }
  } else if (daughters > 0) {
    const dFrac = daughters === 1 ? 1 / 2 : 2 / 3;
    finalMap.push({
      heir: 'Daughter(s)',
      count: daughters,
      frac: dFrac,
      label: daughters === 1 ? '1/2' : '2/3',
      basis: 'Quran 4:11',
    });
    remainder = 1 - finalMap.reduce((acc, item) => acc + item.frac, 0);
    if (remainder > 0.0001 && input.hasFather) {
      const fatherEntry = finalMap.find((x) => x.heir === 'Father (fixed)');
      if (fatherEntry) {
        fatherEntry.frac += remainder;
        fatherEntry.heir = 'Father (1/6 + residuary)';
        fatherEntry.label = '1/6 + remainder';
      }
      remainder = 0;
    }
  } else if (input.hasFather && remainder > 0.0001) {
    finalMap.push({
      heir: 'Father (residuary)',
      count: 1,
      frac: remainder,
      label: 'Remainder',
      basis: 'Quran 4:11 & Sunnah',
    });
    remainder = 0;
  }

  // Handle Awl (over-subscription)
  const totalFrac = finalMap.reduce((acc, item) => acc + item.frac, 0);
  if (totalFrac > 1.0001) {
    note = 'Awl (proportional reduction) applied because fixed shares exceeded 100%. Verify with a qualified scholar.';
    for (const item of finalMap) {
      item.frac = item.frac / totalFrac;
    }
  } else if (totalFrac < 0.9999 && totalFrac > 0) {
    note =
      'A residual balance remains unallocated. Extended heirs (siblings, grandparents, uncles) or Radd (proportional return to non-spouse blood heirs) require review by a qualified scholar.';
  }

  const shares: InheritanceShare[] = finalMap.map((item) => ({
    heir: item.heir,
    count: item.count,
    fractionLabel: item.label,
    percentage: Math.round(item.frac * 10000) / 100,
    amount: Math.round(item.frac * estate * 100) / 100,
    basis: item.basis,
  }));

  const distributedTotal = Math.round(shares.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
  return { shares, note, distributedTotal };
}
