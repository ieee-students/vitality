import { regionToParam } from "../domain/regions";

export function chapterHomePath(): string {
  return "/sbc";
}

export function chapterRegionPath(regionCode: string): string {
  return `/sbc/${regionToParam(regionCode)}`;
}

export function chapterSectionPath(regionCode: string, sectionSlug: string): string {
  return `/sbc/${regionToParam(regionCode)}/${sectionSlug}`;
}
