"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PlatformSettings } from "@/lib/admin/platform-settings";

const PROFILE_FIELDS = ["bio", "country", "city", "clubName", "playingHand", "playingStyle", "level", "dateOfBirth"] as const;
const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"] as const;
const BEST_OF = [3, 5, 7] as const;
const FORMATS = ["SINGLE_ELIMINATION", "ROUND_ROBIN"] as const;
const TIE_BREAKS = ["MATCH_WIN_PERCENTAGE", "HEAD_TO_HEAD", "GAME_DIFFERENCE", "POINT_DIFFERENCE"] as const;

export function PlatformSettingsForm({ initialSettings }: { initialSettings: PlatformSettings }) {
  const router = useRouter();
  const [settings, setSettings] = useState<PlatformSettings>(initialSettings);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  function toggleArray<T extends string>(list: T[], value: T, allowEmpty = true) {
    if (list.includes(value)) {
      if (!allowEmpty && list.length === 1) return list;
      return list.filter((item) => item !== value);
    }
    return [...list, value];
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to save the platform settings.");
        return;
      }
      setSuccess("Platform settings saved.");
      router.refresh();
    } catch {
      setError("The request could not be completed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <h2 className="text-base font-semibold text-slate-900">General settings</h2>
        <p className="mt-0.5 text-sm text-slate-500">Identity and contact details for the platform.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-platform-name" className="mb-1 block text-sm font-medium text-slate-700">
              Platform name
            </label>
            <input
              id="setting-platform-name"
              type="text"
              value={settings.general.platformName}
              onChange={(event) =>
                setSettings({ ...settings, general: { ...settings.general, platformName: event.target.value } })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="setting-support-email" className="mb-1 block text-sm font-medium text-slate-700">
              Support email
            </label>
            <input
              id="setting-support-email"
              type="email"
              value={settings.general.supportEmail}
              onChange={(event) =>
                setSettings({ ...settings, general: { ...settings.general, supportEmail: event.target.value } })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="setting-timezone" className="mb-1 block text-sm font-medium text-slate-700">
              Default timezone
            </label>
            <input
              id="setting-timezone"
              type="text"
              value={settings.general.defaultTimezone}
              onChange={(event) =>
                setSettings({ ...settings, general: { ...settings.general, defaultTimezone: event.target.value } })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="setting-logo" className="mb-1 block text-sm font-medium text-slate-700">
              Platform logo URL
            </label>
            <input
              id="setting-logo"
              type="text"
              value={settings.general.logoUrl}
              onChange={(event) =>
                setSettings({ ...settings, general: { ...settings.general, logoUrl: event.target.value } })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="setting-description" className="mb-1 block text-sm font-medium text-slate-700">
              Platform description
            </label>
            <textarea
              id="setting-description"
              rows={3}
              value={settings.general.platformDescription}
              onChange={(event) =>
                setSettings({ ...settings, general: { ...settings.general, platformDescription: event.target.value } })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <h2 className="text-base font-semibold text-slate-900">Player settings</h2>
        <p className="mt-0.5 text-sm text-slate-500">Which profile fields players may fill in.</p>
        <div className="mt-4 space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Allowed profile fields</legend>
            <div className="flex flex-wrap gap-3">
              {PROFILE_FIELDS.map((field) => (
                <label key={field} className="inline-flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={settings.player.allowedProfileFields.includes(field)}
                    onChange={() =>
                      setSettings({
                        ...settings,
                        player: {
                          ...settings.player,
                          allowedProfileFields: toggleArray(settings.player.allowedProfileFields, field, false),
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
                  />
                  {field}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Player level options</legend>
            <div className="flex flex-wrap gap-3">
              {LEVELS.map((level) => (
                <label key={level} className="inline-flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={settings.player.levelOptions.includes(level)}
                    onChange={() =>
                      setSettings({
                        ...settings,
                        player: {
                          ...settings.player,
                          levelOptions: toggleArray(settings.player.levelOptions, level, false),
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
                  />
                  {level}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="inline-flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={settings.player.profileVisibilityDefault}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  player: { ...settings.player, profileVisibilityDefault: event.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
            />
            New profiles are public by default
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <h2 className="text-base font-semibold text-slate-900">Match &amp; tournament settings</h2>
        <p className="mt-0.5 text-sm text-slate-500">Defaults applied when players create new competitions.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-default-best-of" className="mb-1 block text-sm font-medium text-slate-700">
              Default match format
            </label>
            <select
              id="setting-default-best-of"
              value={settings.match.defaultBestOf}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  match: { ...settings.match, defaultBestOf: Number(event.target.value) as 3 | 5 | 7 },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            >
              {BEST_OF.map((value) => (
                <option key={value} value={value}>
                  Best of {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="setting-tournament-best-of" className="mb-1 block text-sm font-medium text-slate-700">
              Default tournament match format
            </label>
            <select
              id="setting-tournament-best-of"
              value={settings.tournament.defaultBestOf}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  tournament: { ...settings.tournament, defaultBestOf: Number(event.target.value) as 3 | 5 | 7 },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            >
              {BEST_OF.map((value) => (
                <option key={value} value={value}>
                  Best of {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="setting-min-participants" className="mb-1 block text-sm font-medium text-slate-700">
              Default minimum participants
            </label>
            <input
              id="setting-min-participants"
              type="number"
              min={2}
              max={256}
              value={settings.tournament.defaultMinParticipants}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  tournament: { ...settings.tournament, defaultMinParticipants: Number(event.target.value) },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="setting-max-participants" className="mb-1 block text-sm font-medium text-slate-700">
              Default maximum participants
            </label>
            <input
              id="setting-max-participants"
              type="number"
              min={2}
              max={256}
              value={settings.tournament.defaultMaxParticipants}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  tournament: { ...settings.tournament, defaultMaxParticipants: Number(event.target.value) },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium text-slate-700">Available tournament formats</legend>
            <div className="flex flex-wrap gap-3">
              {FORMATS.map((format) => (
                <label key={format} className="inline-flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={settings.tournament.availableFormats.includes(format)}
                    onChange={() =>
                      setSettings({
                        ...settings,
                        tournament: {
                          ...settings.tournament,
                          availableFormats: toggleArray(settings.tournament.availableFormats, format, false),
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
                  />
                  {format.replaceAll("_", " ")}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="inline-flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
            <input
              type="checkbox"
              checked={settings.tournament.defaultRegistrationRequiresApproval}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  tournament: {
                    ...settings.tournament,
                    defaultRegistrationRequiresApproval: event.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
            />
            Tournament registrations require organizer approval by default
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <h2 className="text-base font-semibold text-slate-900">Ranking settings</h2>
        <p className="mt-0.5 text-sm text-slate-500">Eligibility and tie-break configuration for leaderboards.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="setting-min-matches" className="mb-1 block text-sm font-medium text-slate-700">
              Minimum completed matches for ranking eligibility
            </label>
            <input
              id="setting-min-matches"
              type="number"
              min={0}
              max={1000}
              value={settings.ranking.minimumCompletedMatches}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  ranking: { ...settings.ranking, minimumCompletedMatches: Number(event.target.value) },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0B82FF] focus:outline-none"
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Tie-break order</legend>
            <div className="flex flex-wrap gap-3">
              {TIE_BREAKS.map((rule) => (
                <label key={rule} className="inline-flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={settings.ranking.tieBreakOrder.includes(rule)}
                    onChange={() =>
                      setSettings({
                        ...settings,
                        ranking: {
                          ...settings.ranking,
                          tieBreakOrder: toggleArray(settings.ranking.tieBreakOrder, rule, false),
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0B82FF] focus:ring-[#0B82FF]"
                  />
                  {rule.replaceAll("_", " ")}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[#0B82FF] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B82FF]"
        >
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
