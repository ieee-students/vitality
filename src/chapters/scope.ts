import { regionToParam } from "../domain/regions";
import { chapterHomePath } from "./paths";
import type { ScoredChapter } from "./types";

export interface Crumb {
  label: string;
  to?: string;
}

export type ChapterView =
  | { kind: "all"; chapters: ScoredChapter[]; crumbs: Crumb[] }
  | {
      kind: "region";
      chapters: ScoredChapter[];
      regionCode: string;
      regionLabel: string;
      crumbs: Crumb[];
    }
  | {
      kind: "section";
      chapters: ScoredChapter[];
      regionCode: string;
      regionLabel: string;
      sectionName: string;
      sectionSlug: string;
      crumbs: Crumb[];
    }
  | { kind: "missing" };

export function resolveChapterView(
  chapters: ScoredChapter[],
  regionParam?: string,
  sectionSlug?: string,
): ChapterView {
  const home: Crumb = { label: "All regions", to: chapterHomePath() };
  if (!regionParam) {
    return { kind: "all", chapters, crumbs: [{ label: "All regions" }] };
  }
  const inRegion = chapters.filter(
    (chapter) => chapter.regionCode != null && regionToParam(chapter.regionCode) === regionParam.toLowerCase(),
  );
  if (inRegion.length === 0) return { kind: "missing" };
  const regionCode = inRegion[0].regionCode ?? regionParam;
  const regionLabel = inRegion[0].regionLabel ?? regionParam;
  if (!sectionSlug) {
    return {
      kind: "region",
      chapters: inRegion,
      regionCode,
      regionLabel,
      crumbs: [home, { label: regionLabel }],
    };
  }
  const inSection = inRegion.filter((chapter) => chapter.sectionSlug === sectionSlug);
  if (inSection.length === 0) return { kind: "missing" };
  const sectionName = inSection[0].sectionName ?? sectionSlug;
  return {
    kind: "section",
    chapters: inSection,
    regionCode,
    regionLabel,
    sectionName,
    sectionSlug,
    crumbs: [
      home,
      { label: regionLabel, to: `/sbc/${regionParam.toLowerCase()}` },
      { label: sectionName },
    ],
  };
}
