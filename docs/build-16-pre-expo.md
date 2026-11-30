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
| 14 | Added the ERP featured-listings editor, protected publishing endpoint, and guide cards on the portal curation branch. Database migration and rollout pending. |
| 15 | Applied the curated-listings migration and deployed ERP publishing and portal cards. Verified the live guide, listings endpoint and existing eSIM image endpoint respond HTTP 200. |
| 16 | Wired the website eSIM destination into validated order metadata, exposed it on linked completed eSIM orders, and added app preselection. App TypeScript passed. Vercel rejected the ERP build because the shared checkout file is protected. Checkout release review is tracked in ERP draft PR #156. |
| 17 | Live ERP and portal support partner-benefit terms on curated listings. Build 16 shows published benefits in Rewards & Points and passes TypeScript. Live listings API returned HTTP 200 with no listings published. |
| 18 | Deployed the points ledger and authenticated read API, and added balance and recent activity to the Rewards screen. App TypeScript and database permission checks passed. No earning or redemption processing is active. |
| 19 | Deployed a private partner employee roster and verified-email eligibility check. App displays positive eligibility only. Permission checks and app TypeScript passed. Partner enrollment and earning/redemption remain pending. |
| 20 | Deployed partner enrollment and employee roster controls in ERP Promotions. API requires an active admin or manager linked by Auth user ID. No partner or employee records were added during rollout. |
| 21 | Activated the enrolled ICONS MEDIA partner. No active work emails are on its roster. Drafted atomic receipt-based points recording and redemption on the ERP transaction branch. |
| 22 | Deployed private ERP offer terms for partner discount percentage, eligibility, and points earning and redemption terms. ICONS MEDIA has no saved terms. Checkout and points posting are pending. |
| 23 | Saved ICONS MEDIA’s approved 3% discount on all purchases. Points were requested alongside the discount, with earning and redemption rates pending approval. |
| 24 | Saved approved ICONS MEDIA points terms and deployed manager receipt posting and full refund reversal. Confirmed customer RPC access is denied. No receipts posted during rollout. |
| 25 | Deployed the authenticated ICONS MEDIA offer response and added the discount, earning and redemption terms to the app. TypeScript passed. No real receipts were on record. |
| 26 | Deployed an ERP receipt preview for ICONS MEDIA discount, points applied, pre-tax total and points earned. The live receipt ledger was empty. |
| 27 | Added card-only payment messaging and visible unavailable wallet options to app eSIM, finance and IPTV renewal screens. TypeScript passed. Located an existing VoLTE receipt for calculation-only verification. |
| 28 | Added customer QR/manual Rewards Pass and drafted cashier-scoped pass verification. The merchant branch and migration are pending rollout. Checkout posting, pass consumption, cashier provisioning and camera scan are pending. |
| 29 | Connected the merchant form to atomic, one-time receipt posting for ICONS MEDIA earning. The cashier applies the discount in their own till. Merchant redemption, camera scanning, cashier setup, deployment and verification remain pending. |
| 30 | Applied the Rewards Pass migrations and deployed the merchant earning workflow. Merchant page returned HTTP 200, POST-only API rejected GET, and only the server can post receipts. Zero active cashier assignments. |
| 31 | Deployed a standalone merchant workspace and camera QR scanning on compatible browsers, with manual code entry available. Zero active ICONS MEDIA cashiers, so a signed-in scan has not been verified. |

| 32 | Applied the ICONS MEDIA partial-refund migration and deployed the ERP form. Managers enter the cumulative pre-tax subtotal refunded. Points earned are reversed and points redeemed are restored proportionally. Vercel production is Ready. No real refund was submitted. |

| 33 | Drafted cashier-side ICONS MEDIA points redemption on `codex/build16-cashier-redemption` (`53022f3`). The cashier can reserve points before payment, finalize them with a paid receipt, or release the reservation. The TypeScript and TSX changes transpile. Database migration and full portal build are pending. |

| 34 | Applied the cashier redemption migration and deployed the portal from `53022f3`. Production is Ready, and database grants restrict access to the server. No real receipt or redemption was submitted. |

| 35 | Traced eSIM destination handoff in the available storefront source. The eSIM cart line includes `destination_code` and checkout forwards service metadata. Documented the separate checkout approval and Google Play TEST scenarios in ERP draft PR #156. Production checkout and the Android release remain pending. |

| 36 | Rebased the two eSIM destination changes onto the live portal commit `53022f3` and opened draft PR #157 for separate checkout approval. Production and Google Play TEST are pending. |

| 37 | Marked checkout PR #157 ready for review. Confirmed EAS production is configured for a store Android App Bundle. Expo signing access is unavailable in the current workspace. |

| 38 | Deferred ICONS MEDIA automatic receipt capture at the owner’s direction. Verified the Git build configuration is Android 1.0.8 (16), `com.voltemobile.app`, with EAS set to produce a store AAB. Checkout PR #157 has no submitted reviews. |

The full customer app TypeScript and Git diff checks passed in Pass 7. Android device checks remain pending.

## Full Google Play TEST scope

- Partial refund points adjustments and the manager form are deployed from ERP branch `codex/full-build16-rewards` at `30f3a53`.
- The Android AAB can be built independently of the checkout rollout. Exact checkout destination preselection requires PR #157 to be approved and deployed before that flow can be verified in Google Play TEST.

## Remaining

- ICONS MEDIA automatic receipt capture is deferred. Cashier-side redemption is deployed. The first real transaction remains unverified.
- Connect the destination selected at checkout to the confirmed order, including regional plans. Verify the Android guide through Google Play TEST after the upgrades are ready.
- Confirm wallet support through the existing checkout provider.
- Generate the signed Expo Android bundle from Git once Expo EAS access is available. Upload to the existing Google Play test track and use that track for all release testing.
