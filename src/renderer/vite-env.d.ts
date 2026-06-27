/// <reference types="vite/client" />

interface DatapadApi {
  selectCampaignFolder: () => Promise<string | null>;
}

interface Window {
  datapad?: DatapadApi;
}
