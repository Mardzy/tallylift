// The release workflow runs this on `apksigner verify --print-certs` output: it fails unless the APK is signed by
// exactly one certificate and it is the expected one (wrong keystore secret, debug key).
import { readFileSync } from 'node:fs';

/**
 * The distinct signing certificate SHA-256 digests in `apksigner verify --print-certs` output, lowercase.
 * apksigner labels them `Signer #1 certificate ...` for a v1 (JAR) signature and `V2 Signer: certificate ...` /
 * `V3 Signer: certificate ...` for the newer schemes, so a v2/v3-only APK has no `Signer #n` line. The same key
 * signs under several schemes, hence distinct.
 */
export function signerDigests(output: string): string[] {
  const digests = new Set<string>();
  for (const line of output.split(/\r?\n/)) {
    const match =
      /^(?:Signer #\d+|V\d+(?:\.\d+)? Signer(?: \(minSdkVersion=\d+[^)]*\))?)(?: #\d+)?:? certificate SHA-256 digest:\s*([0-9a-fA-F:]+)\s*$/.exec(
        line,
      );
    if (match?.[1]) digests.add(match[1].replaceAll(':', '').toLowerCase());
  }
  return [...digests];
}

const normalise = (fingerprint: string): string => fingerprint.replace(/[\s:]/g, '').toLowerCase();

/** An error message, or undefined when exactly one certificate signs the APK and it is the expected one. */
export function signerProblem(output: string, expected: string): string | undefined {
  const digests = signerDigests(output);
  const want = normalise(expected);
  if (digests.length === 1 && digests[0] === want) return undefined;
  return `The APK is signed with '${digests.join(',')}', expected '${want}'.`;
}

if (process.argv[1]?.endsWith('apk-signer.ts')) {
  const [file, expected] = process.argv.slice(2);
  const problem =
    file && expected
      ? signerProblem(readFileSync(file, 'utf8'), expected)
      : 'usage: apk-signer.ts <certs.txt> <expected sha256>';
  if (problem) {
    console.error(
      `::error title=Wrong signing certificate::${problem} Check the ANDROID_KEYSTORE_* secrets in the release environment (docs/releasing.md).`,
    );
    process.exitCode = 1;
  }
}
