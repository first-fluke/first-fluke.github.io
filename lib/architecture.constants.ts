export const FULLSTACK_STARTER_URL = "https://github.com/first-fluke/fullstack-starter";

export const ARCHITECTURE_LAYER_IDS = [
  "edge",
  "clients",
  "api",
  "data",
  "iac",
] as const;

export type ArchitectureLayerId = (typeof ARCHITECTURE_LAYER_IDS)[number];

export const ARCHITECTURE_LAYER_TECH: Record<ArchitectureLayerId, readonly string[]> = {
  edge: ["TLS / HSTS", "Cloud Armor · WAFv2", "Turnstile · Rate Limit"],
  clients: ["Next.js 16", "React 19", "Flutter", "Orval · swagger_parser"],
  api: ["Litestar", "msgspec", "OAuth PKCE · Passkeys", "RBAC"],
  data: ["Async Worker", "PostgreSQL 16", "Redis 7", "Object Storage"],
  iac: ["Terraform IaC", "Infisical Secrets", "Keyless OIDC CI/CD"],
};

export const CLOUD_TARGET_IDS = ["aws", "gcp", "azure", "oci", "minimal"] as const;

export type CloudTargetId = (typeof CLOUD_TARGET_IDS)[number];

export type DeployViewMode = "rollout" | "elastic";

export interface CloudTargetTech {
  label: string;
  compute: string;
  dataQueue: string;
  edgeSecurity: string;
  cicd: string;
}

/** Verified against first-fluke/fullstack-starter apps/infra/README.md. */
export const CLOUD_TARGET_SPECS: Record<CloudTargetId, CloudTargetTech> = {
  aws: {
    label: "AWS",
    compute: "ECS Fargate",
    dataQueue: "Aurora PostgreSQL 16 · ElastiCache · SQS / SNS",
    edgeSecurity: "CloudFront (OAC) · WAFv2 · ACM TLS",
    cicd: "GitHub Actions OIDC",
  },
  gcp: {
    label: "GCP",
    compute: "Cloud Run",
    dataQueue: "Cloud SQL · Memorystore · Cloud Tasks · Pub/Sub",
    edgeSecurity: "Cloud CDN · Cloud Armor · Google-managed TLS",
    cicd: "Workload Identity Federation",
  },
  azure: {
    label: "Azure",
    compute: "Container Apps (KEDA)",
    dataQueue: "PostgreSQL Flexible · Azure Cache for Redis · Service Bus",
    edgeSecurity: "Front Door · Front Door WAF · Managed TLS",
    cicd: "Entra ID Federated Credential",
  },
  oci: {
    label: "OCI",
    compute: "Container Instances",
    dataQueue: "OCI PostgreSQL · OCI Cache · OCI Queue",
    edgeSecurity: "OCI Load Balancer · OCI WAF · Managed Cert",
    cicd: "Identity Propagation Trust (OIDC)",
  },
  minimal: {
    label: "VM / Freemium",
    compute: "Docker Compose VM · Vercel",
    dataQueue: "PostgreSQL 16 · Redis 7 · Supabase · Backblaze B2",
    edgeSecurity: "nginx limit_req · Let's Encrypt TLS",
    cicd: "Terraform + Ansible · IAP SSH",
  },
};

export const SECURITY_PILLAR_IDS = [
  "https",
  "waf",
  "firewall",
  "access",
  "authorization",
  "observability",
] as const;

export type SecurityPillarId = (typeof SECURITY_PILLAR_IDS)[number];

export const SECURITY_PILLAR_TECH: Record<SecurityPillarId, string> = {
  https: "TLS 1.3 · HSTS · ACM / Google-managed cert · Let's Encrypt",
  waf: "Cloud Armor · AWS WAFv2 · Front Door WAF · Turnstile · Rate Limit",
  firewall: "Private VPC · Internal-only Worker Ingress · Strict Origin & IP Rules",
  access: "OAuth PKCE · WebAuthn Passkeys · Signed Sessions · Fail-closed OIDC Guard",
  authorization: "Multi-tenant Isolation · RBAC · Infisical Least-Privilege Secrets",
  observability: "Error · Security · Deployment Telemetry & Real-time Alerts",
};
