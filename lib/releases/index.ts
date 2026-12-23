export { checkForUpdate, decideUpdate, newestRelease, RELEASES_URL, UpdateCheckError } from './checkForUpdate';
export type { UpdateErrorCode, UpdateResult } from './checkForUpdate';
export { compareVersions, parseVersion } from './compareVersions';
export { installUpdate, InstallUpdateError } from './installUpdate';
export type { InstallErrorCode, InstallOutcome, UpdaterApi } from './installUpdate';
