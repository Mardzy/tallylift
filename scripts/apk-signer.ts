// The release workflow runs this on `apksigner verify --print-certs` output: it fails unless the APK is signed by
// exactly one certificate and it is the expected one (wrong keystore secret, debug key).
import { readFileSync } from 'node:fs';

/**
 * The signing certificate SHA-256 digests in `apksigner verify --print-certs` output, lowercase, one per
 * `certificate SHA-256 digest` line whatever its label (`Signer #1`, `V2 Signer: `, `V3.1 Signer (minSdkVersion=33, ...)`,
 * `Signer (minSdkVersion=...)`). A line whose value is not a hex digest is kept as-is, so it can never match the pin.
 * One key signs under several schemes, so equal digests are the same signer; callers compare the distinct ones.
 */
export function signerDigests(output: string): string[] {
  const digests: string[] = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /certificate SHA-256 digest:\s*(.*?)\s*$/.exec(line);
    if (match?.[1] !== undefined) digests.push(match[1].replaceAll(':', '').toLowerCase());
  }
  return digests;
}

const normalise = (fingerprint: string): string => fingerprint.replace(/[\s:]/g, '').toLowerCase();

/** An error message, or undefined when exactly one certificate signs the APK and it is the expected one. */
export function signerProblem(output: string, expected: string): string | undefined {
  const digests = [...new Set(signerDigests(output))];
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
