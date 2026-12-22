import changelog from '../../../../CHANGELOG.md?raw';
export interface ReleaseNote {
  version: string;
  date: string;
  items: string[];
}

const lastSeenKey = 'dela.release-notes.last-seen';

export interface Highlight {
  afterVersion: string;
  title: string;
  description: string;
  image: string;
  video?: string;
}

// 新介绍放在最前。afterVersion 填上一个已发布的版本，发版时无需提前猜测新版本号。
export const highlights: readonly Highlight[] = [];
const maxHighlights = 3;
const replay = import.meta.env.DEV && import.meta.env.VITE_REPLAY_RELEASE_NOTES === '1';

export function parseReleaseNotes(markdown: string, preview = false): ReleaseNote[] {
  const notes: ReleaseNote[] = [];
  for (const section of markdown.split(/^## /m).slice(1)) {
    const heading = /^(\d+\.\d+\.\d+)\s*-\s*(\S+)/.exec(section);
    if (!heading && !(preview && section.trimStart().startsWith('Unreleased'))) continue;
    const items = section
      .split('\n')
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2).trim());
    if (items.length)
      notes.push({ version: heading?.[1] ?? '未发布', date: heading?.[2] ?? '', items });
  }
  return notes;
}

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return (left[i] ?? 0) - (right[i] ?? 0);
  return 0;
}

export function notesBetween(
  notes: ReleaseNote[],
  lastSeen: string,
  current: string,
): ReleaseNote[] {
  return notes
    .filter(
      (note) =>
        compareVersions(note.version, lastSeen) > 0 && compareVersions(note.version, current) <= 0,
    )
    .sort((a, b) => compareVersions(b.version, a.version));
}

export function takePendingReleaseNotes(current: string) {
  if (replay) {
    return {
      notes: parseReleaseNotes(changelog, true).slice(0, 2),
      highlights: highlights.slice(0, maxHighlights),
    };
  }
  const lastSeen = localStorage.getItem(lastSeenKey);
  if (lastSeen !== null && compareVersions(lastSeen, current) >= 0) return null;
  localStorage.setItem(lastSeenKey, current);
  if (lastSeen === null) return null;
  const notes = notesBetween(parseReleaseNotes(changelog), lastSeen, current);
  if (!notes.length) return null;
  return {
    notes,
    highlights: highlights
      .filter(
        ({ afterVersion }) =>
          compareVersions(lastSeen, afterVersion) <= 0 &&
          compareVersions(afterVersion, current) < 0,
      )
      .slice(0, maxHighlights),
  };
}
