import { connection } from "next/server";

import { PlatformSettingsForm } from "@/components/admin/platform-settings-form";
import { AdminErrorState, AdminPageHeader } from "@/components/admin/admin-ui";
import { getPlatformSettings } from "@/lib/admin/platform-settings";

export const instant = false;

export default async function AdminSettingsPage() {
  await connection();

  let settings: Awaited<ReturnType<typeof getPlatformSettings>>;
  try {
    settings = await getPlatformSettings();
  } catch (error) {
    return <AdminErrorState message={error instanceof Error ? error.message : "Unable to load platform settings."} />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Platform settings"
        description="Configurable platform defaults. Settings are validated before saving and never invalidate existing records."
      />
      <PlatformSettingsForm initialSettings={settings} />
    </div>
  );
}
