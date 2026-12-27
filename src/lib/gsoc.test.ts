import { describe, expect, it } from "vitest";
import {
  GSOC_META,
  GSOC_ORGS,
  getGsocOrgByGithubHandle,
  getGsocOrgBySlug,
  getGsocOrgForRepository,
  gsocOrgDirectoryUrl,
} from "./gsoc";

describe("GSoC 2027 watchlist dataset", () => {
  it("contains the full 2026 cohort with unique slugs", () => {
    expect(GSOC_META.cycle).toBe(2027);
    expect(GSOC_META.sourceYear).toBe(2026);
    expect(GSOC_ORGS).toHaveLength(183);
    const slugs = new Set(GSOC_ORGS.map((org) => org.slug));
    expect(slugs.size).toBe(GSOC_ORGS.length);
  });

  it("has valid https URLs and GitHub handles where mapped", () => {
    expect(GSOC_META.officialSite).toBe("https://summerofcode.withgoogle.com/");
    expect(GSOC_META.directorySource).toBe("https://www.gsocorganizations.dev/");
    for (const org of GSOC_ORGS) {
      expect(org.officialUrl.startsWith("https://summerofcode.withgoogle.com/")).toBe(true);
      if (org.githubOrg) {
        expect(org.githubOrg).toMatch(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/);
      } else {
        // Every unmapped org still needs a manual pointer for newcomers.
        expect(org.website || org.ideasUrl || org.guideUrl).toBeTruthy();
      }
    }
    expect(GSOC_META.githubMappedCount).toBe(178);
  });

  it("looks up orgs by slug and GitHub handle", () => {
    const aossie = getGsocOrgBySlug("aossie");
    expect(aossie?.name).toBe("AOSSIE");
    expect(aossie?.githubOrg).toBe("AOSSIE-Org");
    expect(getGsocOrgByGithubHandle("aossie-org")?.slug).toBe("aossie");
    expect(getGsocOrgForRepository("AOSSIE-Org/SomeRepo")?.slug).toBe("aossie");
    expect(getGsocOrgBySlug("does-not-exist")).toBeNull();
  });

  it("builds safe directory URLs", () => {
    expect(gsocOrgDirectoryUrl("aossie")).toBe(
      "https://www.gsocorganizations.dev/organization/aossie/",
    );
  });
});
