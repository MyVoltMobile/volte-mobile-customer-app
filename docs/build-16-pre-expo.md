# Build 16 pre-Expo report

Android 1.0.8 (16), package `com.voltemobile.app`, based on Play test Build 15 commit `3faf132`.

| Pass | Implemented |
| --- | --- |
| 1 | Home actions and ERP-sponsored carousel, IPTV hero, renewal panel and channel lineup |
| 2 | Services and Finance refresh, shared ERP-managed eSIM hero |
| 3 | More and Support refresh, Android version bump |
| 4 | Profile and Your Offers refresh |
| 5 | Dedicated Rewards tab and Rewards & Points landing screen, with access to Your Offers |
| 6 | Destination Guide accessible from Global eSIM and More, with country selection from account eSIMs and links to Google Maps by category |
| 7 | VoLTE-hosted city search, categorized place cards and map pins in an embedded app view |
| 8 | Verified Vercel preview is Ready and the guide route responds with HTTP 200. Production returned 404, and no Maps configuration was visible in the project environment settings. |
| 9 | Deployed Destination Guide to the live portal. Verified HTTP 200 and the production Maps client bundle. Interactive search and Android checks remain pending. |
| 10 | Live Kingston attractions search returned 12 place cards and map pins. Selecting the Bob Marley Museum card zoomed the map. The current Build 16 branch passed TypeScript and Expo Android export. |
| 11 | Added the web portal navigation link and guide-only embedded layout. Live browser search and map verified without sidebar. Build 16 passed TypeScript and Expo Android export again. EAS sign-in remains required for signed build. |
| 12 | Finished the remaining screen refresh for My Devices, Order History, Notifications, and Search. Search now links to Destination Guide and Rewards & Points. TypeScript passed. |
| 13 | Linked owned eSIM cards to their own Destination Guide coverage and verified TypeScript. Google Play TEST remains on hold while the functional upgrades are pending. |

The full customer app TypeScript and Git diff checks passed in Pass 7. Android device checks remain pending.

## Remaining

- Connect Rewards & Points to partner enrollment and verification, discounts and points earning, balances, activity, and redemption.
- Verify the guide in the Android embedded view. Connect confirmed checkout destinations and ERP-managed curated listings.
- Confirm wallet support through the existing checkout provider.
- Generate the signed Expo Android bundle from Git once Expo EAS access is available. Upload to the existing Google Play test track and use that track for all release testing.
