import rawDataset from "@/data/gsoc-2027-orgs.json";

export type GsocOrg = {
  name: string;
  slug: string;
  description: string;
  category: string;
  topics: string[];
  technologies: string[];
  years: string[];
  totalProjects: number;
  projects2026: number;
  githubOrg: string;
  officialUrl: string;
  ideasUrl: string;
  guideUrl: string;
  website: string;
};

type GsocDataset = {
  sourceYear: number;
  cycle: number;
  orgs: GsocOrg[];
};

const dataset = rawDataset as GsocDataset;

export const GSOC_META = {
  cycle: dataset.cycle,
  sourceYear: dataset.sourceYear,
  orgCount: dataset.orgs.length,
  githubMappedCount: dataset.orgs.filter((org) => org.githubOrg).length,
  /** The official 2027 mentoring org list is not published yet. */
  orgListStatus: "pending" as const,
  orgApplicationsClose: "2027-02-02",
  contributorApplicationsOpen: "2027-03-15",
  officialSite: "https://summerofcode.withgoogle.com/",
  officialTimeline: "https://developers.google.com/open-source/gsoc/timeline",
  directorySource: "https://www.gsocorganizations.dev/",
  announcement:
    "https://opensource.googleblog.com/2026/12/collaborate-code-create-gsoc-2027-is-here.html",
} as const;

export const GSOC_ORGS: readonly GsocOrg[] = dataset.orgs;

const orgsBySlug = new Map<string, GsocOrg>();
const orgsByGithubHandle = new Map<string, GsocOrg>();

for (const org of GSOC_ORGS) {
  orgsBySlug.set(org.slug, org);
  if (org.githubOrg) {
    orgsByGithubHandle.set(org.githubOrg.toLowerCase(), org);
  }
}

export function getGsocOrgBySlug(slug: string | null | undefined): GsocOrg | null {
  if (!slug) return null;
  return orgsBySlug.get(slug.trim().toLowerCase()) ?? null;
}

export function getGsocOrgByGithubHandle(handle: string): GsocOrg | null {
  return orgsByGithubHandle.get(handle.trim().toLowerCase()) ?? null;
}

export function getGsocOrgForRepository(repository: string): GsocOrg | null {
  const [owner] = repository.split("/");
  return owner ? getGsocOrgByGithubHandle(owner) : null;
}

export function gsocOrgDirectoryUrl(slug: string): string {
  return `https://www.gsocorganizations.dev/organization/${encodeURIComponent(slug)}/`;
}
