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

TypeScript and Git diff checks passed through Pass 3. Passes 4–6 still need TypeScript and device checks.

## Remaining

- Finish the app-wide UI and sponsored-placement review.
- Connect Rewards & Points to partner enrollment and verification, discounts and points earning, balances, activity, and redemption.
- Connect confirmed checkout destinations. Add city selection, curated listings and in-app map and list views.
- Confirm wallet support through the existing checkout provider.
- Verify Android flows, prepare the signed Expo bundle and upload to the existing Google Play test track.
