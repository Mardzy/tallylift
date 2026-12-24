// pnpm version:set <x.y.z> or <x.y.z-beta.N>: write one app version into every file that carries it (docs/releasing.md).
import { setVersion } from './version-files.ts';

const version = process.argv[2] ?? '';
try {
  setVersion(version);
  console.log(`App version is now ${version}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
