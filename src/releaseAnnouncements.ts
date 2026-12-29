export interface ReleaseAnnouncement {
  version: string;
}

export type ReleaseAnnouncementCatalog<
  T extends ReleaseAnnouncement = ReleaseAnnouncement,
> = Record<string, T>;

function compareVersions(left: string, right: string): number {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  const length = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < length; index += 1) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

/** After a real upgrade, return the newest unseen announcement of the installed major.minor. */
export function announcementForUpgrade<T extends ReleaseAnnouncement>(
  current: string,
  lastSeen: string | undefined,
  enabled: boolean,
  catalog: ReleaseAnnouncementCatalog<T>,
): T | null {
  if (!enabled || !current || !lastSeen) {
    return null;
  }
  const exactVersion = /^\d+\.\d+\.\d+$/;
  if (!exactVersion.test(current) || !exactVersion.test(lastSeen)) return null;
  const minor = current.slice(0, current.lastIndexOf('.') + 1);
  const unseen = Object.entries(catalog).filter(([version]) =>
    version.startsWith(minor) &&
    compareVersions(version, lastSeen) > 0 &&
    compareVersions(version, current) <= 0);
  const newest = latestAnnouncementVersion(Object.fromEntries(unseen));
  return newest ? catalog[newest] : null;
}

/** Select the newest full semantic version available for manual preview. */
export function latestAnnouncementVersion(
  catalog: Record<string, unknown>,
): string | undefined {
  return Object.keys(catalog).sort(compareVersions).pop();
}

/** Fill the release version placeholder in a localized modal title. */
export function formatReleaseAnnouncementModalTitle(
  template: string,
  version: string,
): string {
  return template.replace('{version}', version);
}

/** Normalize bulleted release notes with blank lines between items for VS Code modal detail. */
export function formatReleaseAnnouncementDetail(body: string): string {
  return body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n\n');
}
