export { checkForUpdate, decideUpdate, newestRelease, RELEASES_URL, UpdateCheckError } from './checkForUpdate';
export type { UpdateErrorCode, UpdateResult } from './checkForUpdate';
export { compareVersions, parseVersion } from './compareVersions';
export { installUpdate, InstallUpdateError } from './installUpdate';
export type { InstallErrorCode, InstallOutcome, UpdaterApi } from './installUpdate';
export { CHECK_EVERY_MS, checkDue } from './updateSchedule';
export { androidApkUrl, androidErrorCode, AndroidInstallError, installAndroidUpdate } from './androidInstall';
export type { AndroidInstallApi, AndroidInstallErrorCode, DownloadProgress } from './androidInstall';
