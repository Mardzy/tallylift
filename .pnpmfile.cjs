// typescript-eslint loads TypeScript's JS API, which TypeScript 7 (the Go compiler this repo type-checks with) does
// not ship. Give typescript-eslint's packages TypeScript 6 of their own instead of the root's 7 as their peer.
// `pnpm typecheck` keeps using 7. Drop this once typescript-eslint supports TypeScript 7.
const TS_FOR_ESLINT = '6.0.3';

function readPackage(pkg) {
  const usesTsApi =
    pkg.name === 'typescript-eslint' || pkg.name.startsWith('@typescript-eslint/') || pkg.name === 'ts-api-utils';
  if (usesTsApi && pkg.peerDependencies?.typescript) {
    delete pkg.peerDependencies.typescript;
    if (pkg.peerDependenciesMeta) delete pkg.peerDependenciesMeta.typescript;
    pkg.dependencies = { ...pkg.dependencies, typescript: TS_FOR_ESLINT };
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
