/** Recorded shape of GET /repos/Mardzy/tallylift/releases, trimmed to the fields the check reads. */
export const releasesBody = (tags: Array<{ tag: string; draft?: boolean; prerelease?: boolean }>) =>
  tags.map(({ tag, draft = false, prerelease = false }) => ({
    tag_name: tag,
    html_url: `https://github.com/Mardzy/tallylift/releases/tag/${tag}`,
    draft,
    prerelease,
  }));
