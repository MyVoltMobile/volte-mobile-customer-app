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

The full customer app TypeScript and Git diff checks passed in Pass 7. Android device checks remain pending.

## Remaining

- Finish the app-wide UI and sponsored-placement review.
- Connect Rewards & Points to partner enrollment and verification, discounts and points earning, balances, activity, and redemption.
- Deploy the portal guide from the `codex/customer-destination-guide` branch. Configure `NEXT_PUBLIC_DESTINATION_MAPS_KEY` with a website-restricted Google Maps Platform key for the portal host and enable Maps JavaScript API and Places API (New). Set `NEXT_PUBLIC_DESTINATION_MAP_ID` to the JavaScript map ID.
- Verify live map search in the portal and Android embedded view. Connect confirmed checkout destinations and ERP-managed curated listings.
- Confirm wallet support through the existing checkout provider.
- Verify Android flows, prepare the signed Expo bundle and upload to the existing Google Play test track.
