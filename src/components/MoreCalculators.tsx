import { useState } from 'react';
import { AppSettings } from '../types/noor';
import {
  calculateFidya,
  calculateInheritance,
  calculateKaffarah,
  calculateQurbaniShares,
  calculateZakat,
} from '../utils/calculators';

export function MoreCalculators({ settings }: { settings: AppSettings }) {
  const sym = settings.currencySymbol;
  const [tab, setTab] = useState<'zakat' | 'fidya' | 'qurbani' | 'inheritance'>('zakat');

  // Zakat inputs
  const [zInput, setZInput] = useState({
    cash: 0,
    bankSavings: 5000,
    goldGrams: 0,
    silverGrams: 0,
    investments: 0,
    businessInventory: 0,
    moneyOwedToYou: 0,
    immediateDebts: 0,
    goldPricePerGram: 85,
    silverPricePerGram: 1.0,
    nisabBasis: 'silver' as 'silver' | 'gold',
  });
  const zOut = calculateZakat(zInput);

  // Fidya & Kaffarah
  const [missedFasts, setMissedFasts] = useState(10);
  const [mealCost, setMealCost] = useState(6);
  const [kType, setKType] = useState<'oath' | 'fast'>('oath');
  const [kCount, setKCount] = useState(1);

  // Qurbani
  const [animalPrice, setAnimalPrice] = useState(700);
  const [animalType, setAnimalType] = useState<'small' | 'large'>('large');
  const [qPeople, setQPeople] = useState(1);

  // Inheritance
  const [inh, setInh] = useState({
    estateValue: 100000,
    deceasedGender: 'male' as 'male' | 'female',
    hasSpouse: true,
    sons: 1,
    daughters: 2,
    hasFather: false,
    hasMother: false,
  });
  const inhOut = calculateInheritance(inh);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['zakat', 'Zakat'],
            ['fidya', 'Fidya & Kaffarah'],
            ['qurbani', 'Qurbani'],
            ['inheritance', "Inheritance (Fara'id)"],
          ] as Array<[typeof tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
              tab === id
                ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                : 'liquid-glass border-slate-900/10 dark:border-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'zakat' && (
        <section className="liquid-glass rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Zakat Calculator (2.5%)</h2>
              <p className="text-xs text-slate-500">Enter current spot gold/silver prices per gram in your local currency.</p>
            </div>
            <select
              value={zInput.nisabBasis}
              onChange={(e) => setZInput((v) => ({ ...v, nisabBasis: e.target.value as 'silver' | 'gold' }))}
              className="px-3 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="silver" className="text-slate-900">Silver Nisab (612.36 g)</option>
              <option value="gold" className="text-slate-900">Gold Nisab (87.48 g)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {(
              [
                ['cash', `Cash on hand (${sym})`],
                ['bankSavings', `Bank savings (${sym})`],
                ['goldGrams', 'Gold held (grams)'],
                ['silverGrams', 'Silver held (grams)'],
                ['investments', `Investments / stocks (${sym})`],
                ['businessInventory', `Trade inventory (${sym})`],
                ['moneyOwedToYou', `Money owed to you (${sym})`],
                ['immediateDebts', `Immediate debts (${sym})`],
                ['goldPricePerGram', `Gold price / gram (${sym})`],
                ['silverPricePerGram', `Silver price / gram (${sym})`],
              ] as Array<[keyof typeof zInput, string]>
            ).map(([k, lbl]) => (
              <label key={k} className="space-y-1">
                <span className="text-slate-500">{lbl}</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={zInput[k] as number}
                  onChange={(e) => setZInput((v) => ({ ...v, [k]: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-900/10 dark:border-white/10">
            <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-[11px] text-slate-500">Net Zakatable</div>
              <div className="font-mono-num text-base font-semibold">{sym}{zOut.netZakatable.toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-[11px] text-slate-500">Nisab Threshold</div>
              <div className="font-mono-num text-base font-semibold">{sym}{zOut.nisabThreshold.toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-[11px] text-slate-500">Status</div>
              <div className="text-base font-semibold">{zOut.isEligible ? 'Above Nisab' : 'Below Nisab'}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--noor-accent-soft)]">
              <div className="text-[11px] text-[var(--noor-accent)]">Zakat Due (2.5%)</div>
              <div className="font-mono-num text-lg font-semibold text-[var(--noor-accent)]">{sym}{zOut.zakatDue.toLocaleString()}</div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Limits: Assumes wealth held for one lunar year (hawl). Retirement accounts, restricted trusts, agricultural produce, and madhhab differences on jewelry should be verified with a qualified scholar.
          </p>
        </section>
      )}

      {tab === 'fidya' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="liquid-glass rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Fidya (Unable to Fast)</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-500">Missed days</span>
                <input type="number" min={0} value={missedFasts} onChange={(e) => setMissedFasts(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">Cost per meal ({sym})</span>
                <input type="number" min={0} step="any" value={mealCost} onChange={(e) => setMealCost(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
              </label>
            </div>
            <div className="text-sm space-y-1">
              <div>1 meal/day (Shafi‘i/Maliki/Hanbali estimate): <strong className="font-mono-num">{sym}{calculateFidya(missedFasts, mealCost, 1)}</strong></div>
              <div>2 meals/day (Hanafi estimate): <strong className="font-mono-num">{sym}{calculateFidya(missedFasts, mealCost, 2)}</strong></div>
            </div>
            <p className="text-xs text-slate-500">Limits: Fidya applies only to those permanently unable to fast (e.g. chronic illness/old age). Temporary illness requires qaza.</p>
          </section>

          <section className="liquid-glass rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Kaffarah (Expiation)</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-500">Type</span>
                <select value={kType} onChange={(e) => setKType(e.target.value as 'oath' | 'fast')} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
                  <option value="oath" className="text-slate-900">Broken Oath (Quran 5:89)</option>
                  <option value="fast" className="text-slate-900">Intentionally Broken Fast</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">Occurrences</span>
                <input type="number" min={1} value={kCount} onChange={(e) => setKCount(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
              </label>
            </div>
            {(() => {
              const out = calculateKaffarah({ type: kType, mealCost, count: kCount });
              return (
                <div className="text-sm space-y-1">
                  <div>People to feed: <strong className="font-mono-num">{out.peopleToFeed}</strong></div>
                  <div>Estimated cost: <strong className="font-mono-num">{sym}{out.monetaryEstimate}</strong></div>
                  <div>Alternative fasting: <strong className="font-mono-num">{out.altFastingDays} days</strong></div>
                </div>
              );
            })()}
            <p className="text-xs text-slate-500">Limits: Order of feeding vs fasting differs by madhhab. Consult your local imam for specific rulings.</p>
          </section>
        </div>
      )}

      {tab === 'qurbani' && (
        <section className="liquid-glass rounded-3xl p-6 space-y-4 max-w-xl">
          <h2 className="font-display text-lg font-semibold">Qurbani (Udhiyah) Share Calculator</h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500">Animal</span>
              <select value={animalType} onChange={(e) => setAnimalType(e.target.value as 'small' | 'large')} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
                <option value="small" className="text-slate-900">Sheep/Goat (1 share)</option>
                <option value="large" className="text-slate-900">Cow/Camel (7 shares)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Animal price ({sym})</span>
              <input type="number" min={0} value={animalPrice} onChange={(e) => setAnimalPrice(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Your shares</span>
              <input type="number" min={1} max={animalType === 'small' ? 1 : 7} value={qPeople} onChange={(e) => setQPeople(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </label>
          </div>
          {(() => {
            const q = calculateQurbaniShares(animalPrice, animalType, qPeople);
            return (
              <div className="text-sm space-y-1 pt-2">
                <div>Cost per share (max {q.maxShares}): <strong className="font-mono-num">{sym}{q.costPerShare}</strong></div>
                <div>Your total contribution: <strong className="font-mono-num text-[var(--noor-accent)]">{sym}{q.totalNeeded}</strong></div>
              </div>
            );
          })()}
        </section>
      )}

      {tab === 'inheritance' && (
        <section className="liquid-glass rounded-3xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold">Islamic Inheritance (Fara&apos;id) — Core Heirs</h2>
            <p className="text-xs text-slate-500">Based on primary fixed shares in Quran 4:11–12. Deduct funeral expenses, debts, and valid wasiyyah (up to 1/3) first.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500">Net Estate ({sym})</span>
              <input type="number" min={0} value={inh.estateValue} onChange={(e) => setInh((v) => ({ ...v, estateValue: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Deceased</span>
              <select value={inh.deceasedGender} onChange={(e) => setInh((v) => ({ ...v, deceasedGender: e.target.value as 'male' | 'female' }))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
                <option value="male" className="text-slate-900">Male</option>
                <option value="female" className="text-slate-900">Female</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Sons</span>
              <input type="number" min={0} value={inh.sons} onChange={(e) => setInh((v) => ({ ...v, sons: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Daughters</span>
              <input type="number" min={0} value={inh.daughters} onChange={(e) => setInh((v) => ({ ...v, daughters: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </label>
            <label className="flex items-center gap-2 pt-5 cursor-pointer">
              <input type="checkbox" checked={inh.hasSpouse} onChange={(e) => setInh((v) => ({ ...v, hasSpouse: e.target.checked }))} className="accent-[var(--noor-accent)]" />
              <span>Surviving {inh.deceasedGender === 'male' ? 'Wife' : 'Husband'}</span>
            </label>
            <div className="flex flex-col justify-center gap-1 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={inh.hasFather} onChange={(e) => setInh((v) => ({ ...v, hasFather: e.target.checked }))} className="accent-[var(--noor-accent)]" />
                <span>Father</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={inh.hasMother} onChange={(e) => setInh((v) => ({ ...v, hasMother: e.target.checked }))} className="accent-[var(--noor-accent)]" />
                <span>Mother</span>
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm text-start">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 text-slate-500">
                  <th className="py-2 text-start font-medium">Heir</th>
                  <th className="py-2 text-start font-medium">Count</th>
                  <th className="py-2 text-start font-medium">Share Rule</th>
                  <th className="py-2 text-start font-medium">%</th>
                  <th className="py-2 text-start font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/5 dark:divide-white/5 font-mono-num">
                {inhOut.shares.map((s) => (
                  <tr key={s.heir}>
                    <td className="py-2.5 font-sans font-medium">{s.heir}</td>
                    <td className="py-2.5">{s.count}</td>
                    <td className="py-2.5 font-sans text-xs text-slate-500">{s.fractionLabel} ({s.basis})</td>
                    <td className="py-2.5">{s.percentage}%</td>
                    <td className="py-2.5 font-semibold">{sym}{s.amount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 rounded-xl p-3">
            <strong>Important limit:</strong> {inhOut.note} Extended heirs (siblings, grandparents, uncles, multiple wives, unborn children) MUST be adjudicated by a qualified Islamic jurist / estate lawyer.
          </p>
        </section>
      )}
    </div>
  );
}
