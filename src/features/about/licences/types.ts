export interface NoticePackage {
  name: string;
  version: string;
}
export interface Notice {
  /** SPDX expression(s) the packages under this text declare. */
  licence: string;
  /** The licence file's text, trimmed. */
  text: string;
  packages: NoticePackage[];
}
export interface MissingNotice extends NoticePackage {
  licence: string;
  homepage: string;
}
export interface Notices {
  notices: Notice[];
  /** Packages that ship no licence file: listed with their declared licence and home page instead. */
  withoutFile: MissingNotice[];
  /** SHA-256 of src-tauri/Cargo.lock when the Rust crates were listed; a test fails when the lockfile changes without a regeneration. */
  cargoLockSha256?: string;
}
