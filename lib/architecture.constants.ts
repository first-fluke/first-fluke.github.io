export const FULLSTACK_STARTER_URL = "https://github.com/first-fluke/fullstack-starter";

/** Floors of the fullstack-starter pavilion, top to bottom. */
export const ARCHITECTURE_LAYER_IDS = ["clients", "api", "worker", "data"] as const;

export type ArchitectureLayerId = (typeof ARCHITECTURE_LAYER_IDS)[number];

/** Deployment targets fullstack-starter ships Terraform for; OCI and a single VM share one tab. */
export const CLOUD_TARGET_IDS = ["aws", "gcp", "azure", "private"] as const;

export type CloudTargetId = (typeof CLOUD_TARGET_IDS)[number];

/** Product names, written the same in every language. */
export const CLOUD_TARGET_LABELS: Record<CloudTargetId, string> = {
  aws: "AWS",
  gcp: "GCP",
  azure: "Azure",
  private: "OCI · VM",
};

export const DEPLOY_VIEW_MODES = ["rollout", "elastic"] as const;

export type DeployViewMode = (typeof DEPLOY_VIEW_MODES)[number];

/** The seven stops of the security walkthrough, in the order the camera visits them. */
export const SECURITY_PILLAR_IDS = [
  "https",
  "waf",
  "firewall",
  "access",
  "authorization",
  "e2e",
  "observability",
] as const;

export type SecurityPillarId = (typeof SECURITY_PILLAR_IDS)[number];
