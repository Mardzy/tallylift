export { checkForUpdate, decideUpdate, newestRelease, RELEASES_URL, UpdateCheckError } from './checkForUpdate';
export type { UpdateErrorCode, UpdateResult } from './checkForUpdate';
export { compareVersions, parseVersion } from './compareVersions';
export { CHECK_EVERY_MS, checkDue } from './updateSchedule';
