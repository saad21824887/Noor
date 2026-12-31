import { useEffect, useState } from 'react';
import { AppSettings, NoorState, PrayerTimesResult, UserProfile } from '../types/noor';
import { MoreTrackers } from './MoreTrackers';
import { MoreCalculators } from './MoreCalculators';
import { MoreFamily, MoreLife } from './MoreLifeAndFamily';
import { MoreSettings } from './MoreSettings';

type MoreTab = 'trackers' | 'ramadan' | 'calculators' | 'life' | 'family' | 'settings';

export function MoreView({
  state,
  profile,
  prayerTimes,
  initialSection,
  onUpdateSettings,
  onUpdateProfile,
  onSelectProfile,
  onAddProfile,
  onUpdateSharedKhatam,
  onReplaceState,
  onResetAll,
}: {
  state: NoorState;
  profile: UserProfile;
  prayerTimes: PrayerTimesResult;
  initialSection?: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string, isKid: boolean) => void;
  onUpdateSharedKhatam: (next: NoorState['sharedKhatam']) => void;
  onReplaceState: (next: NoorState) => void;
  onResetAll: () => void;
}) {
  const [tab, setTab] = useState<MoreTab>((initialSection as MoreTab) || 'trackers');

  useEffect(() => {
    if (initialSection && ['trackers', 'ramadan', 'calculators', 'life', 'family', 'settings'].includes(initialSection)) {
      setTab(initialSection as MoreTab);
    }
  }, [initialSection]);

  return (
    <div className="space-y-6 noor-enter">
      <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass overflow-x-auto max-w-full">
        {(
          [
            ['trackers', 'Trackers'],
            ['ramadan', 'Ramadan'],
            ['calculators', 'Calculators'],
            ['life', 'Hijri, Records & Eid'],
            ['family', 'Family & Kids'],
            ['settings', 'Settings'],
          ] as Array<[MoreTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {(tab === 'trackers' || tab === 'ramadan') && (
        <MoreTrackers
          profile={profile}
          settings={state.settings}
          prayerTimes={prayerTimes}
          mode={tab}
          onUpdateProfile={onUpdateProfile}
        />
      )}
      {tab === 'calculators' && <MoreCalculators settings={state.settings} />}
      {tab === 'life' && <MoreLife profile={profile} settings={state.settings} onUpdateProfile={onUpdateProfile} />}
      {tab === 'family' && (
        <MoreFamily
          profiles={state.profiles}
          activeProfile={profile}
          sharedKhatam={state.sharedKhatam}
          onSelectProfile={onSelectProfile}
          onAddProfile={onAddProfile}
          onUpdateProfile={onUpdateProfile}
          onUpdateSharedKhatam={onUpdateSharedKhatam}
        />
      )}
      {tab === 'settings' && (
        <MoreSettings
          state={state}
          onUpdateSettings={onUpdateSettings}
          onReplaceState={onReplaceState}
          onResetAll={onResetAll}
        />
      )}
    </div>
  );
}
