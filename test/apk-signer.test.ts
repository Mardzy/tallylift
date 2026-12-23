import { describe, expect, it } from 'vitest';
import { signerDigests, signerProblem } from '../scripts/apk-signer.ts';

const DIGEST = 'd701811e6e4f1976eaa71ec181f9a067b030274e0293d61040355c2606668d49';
const FINGERPRINT = 'D7:01:81:1E:6E:4F:19:76:EA:A7:1E:C1:81:F9:A0:67:B0:30:27:4E:02:93:D6:10:40:35:5C:26:06:66:8D:49';

// Taken from the failed dry run (run 51402897094): a v2-only APK.
const V2_ONLY = `V2 Signer: certificate DN: CN=TallyLift
V2 Signer: certificate SHA-256 digest: ${DIGEST}
V2 Signer: certificate SHA-1 digest: 89242a02aa655d282ae97a78f5c4e9027e08615d
V2 Signer: certificate MD5 digest: 4d576bf43ed915613b789bd05662c046
`;
const V1 = `Signer #1 certificate DN: CN=TallyLift\nSigner #1 certificate SHA-256 digest: ${DIGEST}\n`;

describe('signerDigests', () => {
  it('reads a v2-only APK', () => expect(signerDigests(V2_ONLY)).toEqual([DIGEST]));
  it('reads a v1 APK', () => expect(signerDigests(V1)).toEqual([DIGEST]));
  it('counts one key signing under several schemes once', () =>
    expect(signerDigests(`${V1}${V2_ONLY}V3 Signer: certificate SHA-256 digest: ${DIGEST}\n`)).toEqual([DIGEST]));
  it('reads nothing from other lines', () => expect(signerDigests('Verified using v2 scheme: true\n')).toEqual([]));
});

describe('signerProblem', () => {
  it('accepts the expected certificate, colons and case ignored', () =>
    expect(signerProblem(V2_ONLY, FINGERPRINT)).toBeUndefined());
  it('rejects another certificate', () =>
    expect(signerProblem(V2_ONLY.replaceAll(DIGEST, 'ab'.repeat(32)), FINGERPRINT)).toContain("signed with 'abab"));
  it('rejects two different certificates', () =>
    expect(
      signerProblem(`${V1}V2 Signer: certificate SHA-256 digest: ${'ab'.repeat(32)}\n`, FINGERPRINT),
    ).toBeDefined());
  it('rejects output with no certificate', () => expect(signerProblem('', FINGERPRINT)).toContain("signed with ''"));
});
