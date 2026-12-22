import { isTauri } from '@tauri-apps/api/core';
import { appDataDir } from '@tauri-apps/api/path';
import { useQuery } from '@tanstack/react-query';
import { useOnboardingStore } from '../shared/onboarding';
import { isSampleData } from './dataFolder';

/** Whether the open folder is the bundled sample data (the app's own folder is only known once the device answers). */
export function useSampleData(dir: string | null): boolean {
  const firstRun = useOnboardingStore(s => s.firstRun);
  const { data } = useQuery({
    queryKey: ['app', 'dataDir'],
    queryFn: appDataDir,
    enabled: isTauri(),
    staleTime: Infinity,
  });
  return isSampleData({ dir, firstRun, appDir: data ?? null });
}
