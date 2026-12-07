/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [],
  // Show a minimal offline notice for navigations that miss cache — this is
  // a staff tool for spotty clinic connectivity, not a fully offline app.
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

// Previous installs used Serwist's Next.js default runtime caches. Remove the
// caches that may contain route responses or uploads when this worker activates.
const retiredCaches = [
  "apis",
  "cross-origin",
  "next-data",
  "next-image",
  "others",
  "pages",
  "pages-rsc",
  "pages-rsc-prefetch",
  "static-audio-assets",
  "static-data-assets",
  "static-image-assets",
  "static-video-assets",
];
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all(retiredCaches.map((name) => caches.delete(name))));
});

serwist.addEventListeners();
