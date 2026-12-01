/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface Window {
  AppMintIAP?: import("./lib/appmint-iap").AppMintIAPBridge;
}
