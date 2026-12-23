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
}
