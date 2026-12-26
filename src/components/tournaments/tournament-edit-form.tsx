"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base";

type EditableTournament = {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  rules: string | null;
  bannerImage: string | null;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  format: string;
  maxParticipants: number;
  minParticipants: number;
  bestOf: number;
  status: string;
};

function toLocalInputValue(iso: string) {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000).toISOString().slice(0, 16);
}

export function TournamentEditForm({ tournament }: { tournament: EditableTournament }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(tournament.bannerImage);
  const [bannerUrl, setBannerUrl] = useState(tournament.bannerImage ?? "");
  const [bannerError, setBannerError] = useState("");

  function onBannerChange(file: File | null) {
    setBannerError("");
    setBannerFile(file);

    if (!file) {
      setBannerPreview(bannerUrl || null);
      return;
    }

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setBannerError("Upload a PNG, JPEG, or WebP image.");
      setBannerFile(null);
      setBannerPreview(bannerUrl || null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setBannerError("Banner size must be 5MB or less.");
      setBannerFile(null);
      setBannerPreview(bannerUrl || null);
      return;
    }

    setBannerPreview(URL.createObjectURL(file));
  }

  async function submit(formData: FormData) {
    setSaving(true);
    setError("");

    try {
      let uploadedBanner = bannerUrl;

      if (bannerFile) {
        setUploadingBanner(true);
        setBannerError("");

        const uploadData = new FormData();
        uploadData.append("file", bannerFile);

        const uploadResponse = await fetch("/api/tournaments/banner", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = await uploadResponse.json().catch(() => ({}));

        if (!uploadResponse.ok) {
          setBannerError(uploadResult.error ?? "Could not upload the banner image.");
          setUploadingBanner(false);
          setSaving(false);
          return;
        }

        uploadedBanner = uploadResult.bannerImage ?? "";
        setBannerUrl(uploadedBanner);
        setUploadingBanner(false);
      }

      const toIso = (value: FormDataEntryValue | null) => {
        const parsed = new Date(String(value ?? ""));
        if (Number.isNaN(parsed.getTime())) throw new Error("Enter valid dates for the tournament.");
        return parsed.toISOString();
      };

      const payload = {
        name: String(formData.get("name") ?? "").trim(),
        description: String(formData.get("description") ?? ""),
        location: String(formData.get("location") ?? "").trim(),
        rules: String(formData.get("rules") ?? ""),
        format: String(formData.get("format") ?? "SINGLE_ELIMINATION"),
        maxParticipants: Number(formData.get("maxParticipants") ?? 16),
        minParticipants: Number(formData.get("minParticipants") ?? 2),
        bestOf: Number(formData.get("bestOf") ?? 5),
        startDate: toIso(formData.get("startDate")),
        endDate: toIso(formData.get("endDate")),
        registrationDeadline: toIso(formData.get("registrationDeadline")),
        bannerImage: uploadedBanner,
      };

      const response = await fetch(`/api/tournaments/${tournament.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(result.error ?? "Could not update the tournament.");
        setSaving(false);
        return;
      }

      router.refresh();
      setSaving(false);
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not update the tournament.",
      );
      setSaving(false);
    }
  }

  return (
    <form
      action={submit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2 text-sm font-medium">
          Tournament name
          <input
            required
            name="name"
            minLength={3}
            maxLength={120}
            defaultValue={tournament.name}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Location
          <input name="location" maxLength={200} defaultValue={tournament.location ?? ""} className={inputClass} />
        </label>

        <div className="text-sm font-medium">
          <span className="block">Banner image</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => onBannerChange(event.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700"
          />
          {bannerPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bannerPreview}
              alt="Banner preview"
              className="mt-3 h-32 w-full rounded-xl border border-slate-200 object-cover"
            />
          ) : null}
          {bannerError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {bannerError}
            </p>
          ) : null}
        </div>

        <label className="text-sm font-medium">
          Start date
          <input
            required
            name="startDate"
            type="datetime-local"
            defaultValue={toLocalInputValue(tournament.startDate)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          End date
          <input
            required
            name="endDate"
            type="datetime-local"
            defaultValue={toLocalInputValue(tournament.endDate)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Registration deadline
          <input
            required
            name="registrationDeadline"
            type="datetime-local"
            defaultValue={toLocalInputValue(tournament.registrationDeadline)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Format
          <select name="format" defaultValue={tournament.format} className={inputClass}>
            <option value="SINGLE_ELIMINATION">Single elimination</option>
            <option value="ROUND_ROBIN">Round robin</option>
          </select>
        </label>

        <label className="text-sm font-medium">
          Maximum players
          <input
            required
            name="maxParticipants"
            type="number"
            min="2"
            max="256"
            defaultValue={tournament.maxParticipants}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Minimum players
          <input
            required
            name="minParticipants"
            type="number"
            min="2"
            max="256"
            defaultValue={tournament.minParticipants}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium">
          Match format
          <select name="bestOf" defaultValue={String(tournament.bestOf)} className={inputClass}>
            <option value="3">Best of 3</option>
            <option value="5">Best of 5</option>
            <option value="7">Best of 7</option>
          </select>
        </label>

        <label className="sm:col-span-2 text-sm font-medium">
          Description
          <textarea name="description" rows={3} maxLength={2000} defaultValue={tournament.description ?? ""} className={inputClass} />
        </label>

        <label className="sm:col-span-2 text-sm font-medium">
          Rules
          <textarea name="rules" rows={3} maxLength={5000} defaultValue={tournament.rules ?? ""} className={inputClass} />
        </label>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || uploadingBanner}
        className="rounded-full bg-[#0B82FF] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {uploadingBanner ? "Uploading banner…" : saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
