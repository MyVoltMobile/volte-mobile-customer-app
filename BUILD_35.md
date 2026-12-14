# Android 35 · 1.0.23

Keep every change requiring Expo or Google Play in release/android-35-finance until the owner authorizes the build. Update this log with each mobile fix. Backend and web deployments can ship independently.

- Home shows the gift icon and a personalised offer for the signed-in customer. Published Trade-Up options take priority over welcome offers.
- Show the exact welcome offer deadline in Jamaica time and explain availability.
- Open Offers from campaign notifications. Ordinary alerts continue to open Notifications.
- Suppress generic financing promotions after acceptance and during application processing.
- Keep browser agreement signing and the return to Finance in this release.

Before release, check TypeScript, run the Android production build, confirm versionCode 35 is unused and verify the signed bundle before submission. No pilot charges or device assignments.

## Trade-Up invitations

Show eligible invitations on Home and Offers. Accept requests a quotation and leaves the original agreement intact. Hide expired invitations. The server enforces 30 days to accept and a 90-day pause after expiry. Management approves final pricing separately.

- Store points in Rewards show a 1,000-point milestone and 10,000-point redemption threshold separately from partner points. Redemption occurs on signed-in website checkout. No Expo build submitted.

- Verified first-time app registration earns 300 store points once. Signup shows eligibility and Rewards displays the confirmed grant. No bonus on reinstall or linking an existing profile.
