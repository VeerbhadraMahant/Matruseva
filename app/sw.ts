/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { NetworkOnly, Serwist } from "serwist";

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
  // Fetch clinical pages from the network and leave only the offline notice in the precache.
  runtimeCaching: [{
    matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
    handler: new NetworkOnly(),
  }],
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.mode === "navigate";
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
