import { getDatabase } from './db';
import { enqueueWrite } from './write-queue';

export type AppSettingKey = 'onboarding_completed' | 'notification_primer_shown';

export async function getSetting(key: AppSettingKey): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = $key',
    { $key: key },
  );
  return row?.value ?? null;
}

export function setSetting(key: AppSettingKey, value: string, now = Date.now()): Promise<void> {
  return enqueueWrite(async () => {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ($key, $value, $now)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      { $key: key, $value: value, $now: now },
    );
  });
}

export async function isOnboardingCompleted(): Promise<boolean> {
  return (await getSetting('onboarding_completed')) === '1';
}

export function markOnboardingCompleted(): Promise<void> {
  return setSetting('onboarding_completed', '1');
}

export async function isNotificationPrimerShown(): Promise<boolean> {
  return (await getSetting('notification_primer_shown')) === '1';
}

export function markNotificationPrimerShown(): Promise<void> {
  return setSetting('notification_primer_shown', '1');
}
