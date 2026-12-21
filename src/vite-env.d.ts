/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AD_GROUP_BANNER?: string;
  readonly VITE_AD_GROUP_INTERSTITIAL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
