# Arcade Welcome Trip 1.5 · A fair that lasts beyond closing time

Two strangers at a fair in Chile pass a light back and forth. Together they can earn Brisa, a seagull who carries a new mission into a second Alpha Arcade game. The test is simple. **Can a player come back on another day after the original fair station has shut down?**

[Try the English demo](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html?lang=en) · [Probar en español](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html) · [Evidence directory](../evidence/1.5/) · [Pilot plan in Spanish](PILOTO-1.5.md)

Arcade Welcome Trip received second place at Ideathon Chile. The following review separates a working prototype, reproducible engineering tests and the field evidence still needed. The team has no measured visitor cohort to report in this release.

## A two-minute review with no account or wallet

1. Open the [review page](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html?lang=en). Select **Verify sample round**. A simulated pair plays the same 45-second game engine in accelerated time. The replay endpoint receives 2,700 button states and a version. It recomputes the result. The expected sample is **19 passes, 9 beacons, 710 points**. These figures describe one synthetic example.
2. Choose **Try Brisa on Fuji**, then **Test both passes on Fuji**. This is a separate contract experiment with two synthetic accounts. It sends an ephemeral test authorization to a public Fuji node, which can see your IP. It does not use your wallet, issue an asset to you or write to the chain.
3. Select **Pass A** and fly. Use the arrows or drag vertically. Collect a shell, then go through a gold ring. Light three beacons in 30 seconds. Switch to **Pass B** to play as Rotor. The bonus route awards no extra leaderboard points. If the public node is unavailable, guest play with Rotor remains accessible.
4. Download the JSON result. Inspect the block, code fingerprints, balances and rejected operations. [The field measurement panel](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/piloto.html) is in Spanish. Select **Probar con un ensayo** to open an excluded rehearsal. It cannot inflate the pilot results.

The synthetic replay and synthetic contract execution are deliberately separate checks. Neither authorizes the other. A player can also [play the actual cooperative game](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/arcade.html) or use [two phones and a QR station](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr), with the fair UI in Spanish.

## Where Avalanche earns its place

Firebase is sufficient for the live room and a single operator's game catalog. An independent game should be able to ask a narrower question after the fair is over. Does the authenticated account hold one Brisa in the pinned edition? A deployed, non-transferable ERC-1155 on Avalanche Fuji would allow that check without granting the second game access to the fair database or requiring the original station to stay online.

This release targets two first-party Alpha Arcade games. External game compatibility remains a test for a future integrator. The edition relies on an authorized issuer who confirms the game outcome. The player still needs access to the same account, a trusted endpoint and available testnet state. The companion can return. Avatar details, personal bests and other local inventory stay on the original device.

## Evidence and limits

| Check | Reproducible observation | Limitation |
| --- | --- | --- |
| [Round recalculation](../evidence/1.5/review-preview.json) | The public Preview returned the expected score and the browser rejected a one-point discrepancy. | This voluntary button replay cannot establish who played. The issuer must review the actual round. |
| [Fuji node](../evidence/1.5/pilot-proof.json) and [browser](../evidence/1.5/fuji-browser-preview.json) | An actual read-only call used the pilot contract code on chain 43113. A changed from 0 to 1, B stayed at 0. A duplicate, another issuer and a mismatched pass failed. | State disappeared at the end of the call. No deployment, transaction hash, public claim or personal asset resulted. |
| [Fair flow](../evidence/1.5/brisa-trip-preview.json) | An isolated station and two mobile contexts used the test Firebase project. The original room was closed before testing a returning account. | Signed test credentials, an email adapter and an in-memory chain replace live identity and issuance. |
| [Return flow](../evidence/1.5/brisa-return-study.json) | A fresh browser session recovered a test companion without querying Firebase. A different account received Rotor. The participant could opt into a separate signed report after a completed flight. | No real OTP, real cross-device recovery or on-chain transaction. |
| [Game logic](../evidence/1.5/beacon-stress.json) | Across 5,000 deterministic pairs the same movement produced the same base score. Another 5,000 stationary runs never lit a beacon. | Automated inputs know the course. There is no human completion-rate claim. |
| [Measurement](../evidence/1.5/piloto-preview.json) | Simulated claims and voluntary signatures exercised deduplication, excluded flights and the missing-data path. | A signature shows account control. Block references alone cannot prove attendance, the time of signing or actual play. |

### Repeat the checks from source

Use Node 24 and pnpm 11 on the `feature/piloto-avalanche-1.5` branch. Browser tests require a local Chrome or Playwright Chromium installation.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm test
pnpm test:review
pnpm test:beacons
pnpm test:study
node scripts/verify-evidence.mjs
pnpm check:pilot
```

The last command needs internet access to the public [Fuji C-Chain RPC](https://build.avax.network/docs/rpcs/c-chain). Each run can reference a different block. Compare `initHash` and `runtimeHash` with the compiled output in `public/js/BrisaFuji.json`, and the read-only results with [the captured JSON](../evidence/1.5/pilot-proof.json). The test uses [eth_call](https://build.avax.network/docs/rpcs/c-chain/eth/eth_call) and [this Solidity harness](../contracts/EnsayoPiloto.sol). It does not require an account secret or test AVAX.

The current [BrisaFuji contract](../contracts/BrisaFuji.sol) uses the same code as the previous 1.4 candidate. The new [browser proof](../src/sdk/pilot-proof.js) now exercises that exact code. For integration, read the [bilingual reader guide](LECTOR.md) and inspect [the stricter runtime checks](../src/fuji/chain.js). Contract address and verified user identity must come from trusted configuration and an authenticated session.

## Proposed delivery gates over eight weeks

| Period | Proposed USD | Acceptance evidence still needed |
| --- | ---: | --- |
| Weeks 1–3 | 4,000 | Enable email recovery with Privy, link server-side game validation to issuance, publish one test edition on Fuji with a dedicated operator wallet, show an authorized test receipt, duplicate protection and opt-out. |
| Weeks 4–5 | 2,400 | Recover Brisa on a fresh device with the original room deleted. Check an empty account and an outage. Have an independent developer use the reader with the bilingual guide. |
| Weeks 6–8 | 1,600 | Run a Chilean pilot early enough for follow-up. Report costs, attendance limits, missing data and observations from an organizer. Separate a controlled rehearsal if a venue is unavailable. |

The proposed total remains **US$8,000**. These development milestones and payments are subject to Team1 review and approval.

We aim for 50 event passes with a completed game, 15 voluntary adult claims and 5 distinct claimants playing again on calendar days 1–7 in Santiago after the fair closes. Count only opted-in claims with matching receipts. Report signed flight declarations and independently corroborated returns separately. A first-party controlled test, a grant, an award and a live audience are different types of evidence.

We also want to know whether the game made a human introduction possible. Ask willing pairs if they met at the fair. Observe how many new pairs completed a first pass in 15 seconds without help. Keep the sample sizes, refusals and dropouts visible. This is a pilot hypothesis, with no venue or regional partnership confirmed.

[Internal five-perspective evaluation in Spanish](EVALUACIONES-1.5.md) · [Security boundaries](../SECURITY.md) · [Program information](https://www.team1.network/grants)
