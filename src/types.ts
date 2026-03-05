export interface PluginManifest {
  name: string;
  version: string;
  description: string;
  author: string;
  homepage?: string;
  license?: string;
  keywords?: string[];
  main: string;
  skills?: SkillDefinition[];
  dependencies?: Record<string, string>;
  engines?: {
    "open-thing"?: string;
  };
}

export interface SkillDefinition {
  name: string;
  description: string;
  trigger?: string;
  handler: string;
}

export interface InstalledPlugin {
  name: string;
  version: string;
  source: "marketplace" | "local";
  installPath: string;
  installedAt: string;
  manifest: PluginManifest;
}

export interface PluginRegistry {
  version: string;
  plugins: Record<string, InstalledPlugin>;
}

export interface MarketplacePlugin {
  name: string;
  org: string;
  version: string;
  description: string;
  author: string;
  downloads: number;
  stars: number;
  keywords: string[];
  tarballUrl: string;
  manifestUrl: string;
}

export interface MarketplaceSearchResult {
  total: number;
  plugins: MarketplacePlugin[];
}

export interface PluginInstallOptions {
  force?: boolean;
  version?: string;
}
