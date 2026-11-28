import { useLocation } from "react-router-dom";

export function useChapterRoute(): { regionCode?: string; sectionSlug?: string } {
  const { pathname } = useLocation();
  const [root, regionCode, sectionSlug] = pathname.split("/").filter(Boolean);
  if (root !== "sbc" || !regionCode || regionCode === "how-to-export" || regionCode === "update") return {};
  return { regionCode, sectionSlug };
}
