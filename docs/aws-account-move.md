# Nova AWS account move — December 4, 2026

## Current state

User requested the previous Nova deployment in the new AWS account. Target account: `250743083446` (Sunlit Servers), region `us-east-2`.

Update: the official AWS CLI was downloaded from Amazon, its signature verified, and extracted under the user's LocalAppData/NovaAwsTools. Temporary AWS login succeeded for the new account using profile `nova-move-250743083446`. No long-term AWS access keys were created.

Created compatible Amplify Hosting app `dfe9ub9t2h0uu` (`nova`, `WEB_COMPUTE`) through the official API, avoiding the console's incompatible Gen3 workflow. Live main hostname: `https://main.dfe9ub9t2h0uu.amplifyapp.com`. Both the initial full site/server build and the Roblox-launcher follow-up succeeded through BUILD, DEPLOY and VERIFY.

Created `nova-public-assets-250743083446` in us-east-2. Only HTTPS GetObject for `content/*` is public; ACLs stay blocked. CORS allows GET/HEAD from the exact new main origin. Configured Amplify content rewrites and existing response headers. Public/content excluding local-schedule-i and the Roblox engine are fully uploaded. The asset audit matched all 6,040 expected files by presence and size with zero missing/mismatched entries. The replacement relay/build role and isolated deployment branch are described below; main/local working-tree changes were not reset.

Local `npm run build` and all four production-server/relay-origin tests passed. These are not a live-site verification. A minimal secret-free server-hosting package was tested on `migration-check`: deployment reported success, but `/healthz` returned 404 and `/static/index.html` was served verbatim. The direct upload path therefore DOES NOT consume the server deployment manifest. Never upload the actual compute bundle or secrets this way. The test branch is being removed; use a connected repository/build deployment for the real server.

The user cannot access the old AWS account because of its credits. They signed into the existing Firebase project `nova-chat-43a18` and generated/downloaded a new key themselves. The latest matching download was validated with a read-only Firebase Admin request. A private copy/config is under `%LOCALAPPDATA%/NovaAwsTools/private`, outside the repository. Firebase authorized domains now include `main.dfe9ub9t2h0uu.amplifyapp.com`, preserving all existing domains. No account data was reset.

GitHub Hosting authorization was completed by the user. The app is connected to `hybridvoid996-cloud/NovaV2Xbox`. The setup wizard overwrote app environment variables; these were restored privately afterward. Current keys include Firebase, asset bucket/region, exact main login origin/trusted origin, preuploaded-assets flag, Wisp relay URL, and disabled unnecessary live CLI updates. Other provider API keys have not been recovered from the old AWS account.

Created role `nova-amplify-build`: trusts Amplify for this account and this app's branches only; permits listing/uploading this bucket's `content/` prefix only. First main build failed because the trust policy originally used the app ARN instead of the branch ARN. Fixed to `apps/dfe9ub9t2h0uu/branches/*`. No administrator policy attached.

Published isolated Git branch `codex/aws-restore-20261204` using a separate temporary Git index; original main branch, working tree and actual index were not committed/reset. First snapshot `5a69b96b...` contains current production source and related tests; follow-up `3d421d9444761cf240c0fbb19d2d95c951a3ac9d` adds the packaged Roblox launcher. No credentials were included. The production branch uses display prefix `main`, preserving the intended hostname. The old failed `main` build uses display prefix `previous-build`, auto-build disabled. Job 1 on the restoration branch is building; job 2 is queued for the hosted Roblox launcher. Build 1 prepared a 94,609,036-byte private compute bundle successfully and is packaging/uploading the remaining static files.

Created replacement Lightsail `nova-relay`, Nano, one node, verified $7/month base price. URL: `https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com`. Deployment 1 is activating with official `node:22-bookworm-slim`, integrity-checked bootstrap package `content/runtime/nova-relay-20261204.tgz`, SHA256 `9a8ee30553c2177fb60cd3af8f7ded0c2b61c2914889b743e9011ca9449386c6`. Private Firebase config and exact main origin are in its environment, not the public bootstrap package. Health and Wisp validation still pending.

Asset transfer session 41660 remains active. Local content excluding `local-schedule-i` is 3,119 files / 10,725,543,147 bytes. Bucket last measured 4,045 objects / 7,784,933,133 bytes including some additional Roblox assets. Separate engine upload session 54332 is active; after syncing it uploads the patched `WasmPlayer.js`. Public/blox contains only host files, bundled Epoxy and readiness metadata; engine files map through fixed S3 rewrites. All 12 Roblox route/shell tests passed. Live rendering/join remains to be tested.

Verified after initial build: root, home, Roblox, movies, music and shop HTML return 200 with COOP same-origin and COEP credentialless. `/healthz` returns 200. Login-handoff configuration reports the new main origin. The stamped connection bundle points to the new relay. Private runtime-config, compute runtime-config and `.env` paths return 404. Unsigned owner-control POST returns 401.

Firebase Admin authentication and a bounded existing-account database read succeeded; no account data was reset. Movie home API returns 200 JSON; music catalog returns 200 JSON with 111 tracks for the test query. Browser login page renders the current Nova design without console errors, and Monkey Mart reached rendered gameplay.

Relay deployment 1 is ACTIVE/RUNNING. `/healthz` is 200. Exact main-origin Wisp handshake succeeds, unrelated origin gets 403, and a real HTTP request to example.com through Wisp returns HTTP/1.1 200 OK. Engine S3 rewrite serves WebClient.wasm with application/wasm.

Latest follow-up build 2 SUCCEEDED through all stages. `/blox/status.json` returns 200 with ready true, `/blox/host.js` is 200 with the replacement relay configured, and Epoxy is 200. The live login tab was left open as the deliverable. A final extra Roblox browser tab failed because the preview browser reported ERR_NETWORK_IO_SUSPENDED; the deployed Roblox files and server HTTP checks passed, but a real signed-in Nova session/Roblox game join has not been performed by the agent. Third-party provider catalogs were checked, not every stream/song/game. Other old server API keys were unavailable, so no claim that paid/provider-key integrations were recovered. No old AWS resources or Firebase accounts were deleted.

The authenticated console defaults to Amplify Gen 3. GitHub is now connected to `hybridvoid996-cloud/NovaV2Xbox`. The documented Amplify Hosting console URL still redirects back to Gen 3, but the legacy Hosting API accepted app creation. CloudShell still fails with: “Your account verification is in progress. This may take up to two days for new accounts.” This blocks CloudShell, not the Hosting API. No environment was deleted or verification control bypassed.

## Preserve the existing architecture

- Existing hosting app: `dnw9x6dxqh8lf`, branch `main`, with private Node compute and static assets.
- Existing public asset bucket: `nova-public-assets-542601847620`, under `content/`.
- Existing relay: Lightsail `nova-relay` in `us-east-2`; exact-origin allowlist and public HTTPS destinations only.
- Firebase remains the account/database system. Do not create a replacement account database or reset player accounts.
- Previous documented spending authorization: up to $10/month. A second relay and transfer/build charges must not be silently treated as free or as covered by a hard cap.

## Compatibility check

Nova uses `.amplify-hosting/deploy-manifest.json` with custom Node compute. AWS's current migration guide says arbitrary deployment-specification server apps have no Gen 3 adapter and should remain on Amplify Hosting. Do not upload only the static UI into Gen 3 and claim the API/login migration is complete.

Reference: https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html

## Next steps after account verification

1. Confirm access to compatible Amplify Hosting, or prepare and test an explicitly supported alternative before creating an app.
2. Complete GitHub sign-in and review repository authorization for `hybridvoid996-cloud/NovaV2Xbox`. Prefer repository-specific access.
3. Review and stage the intended repository revision; the workspace contains extensive uncommitted changes.
4. Create the target public-assets bucket (proposed name `nova-public-assets-250743083446`) and replace old-account bucket ARNs in the reviewed policy documents. Keep uploads scoped to `content/`; permit only public HTTPS reads, no listing/writes for visitors.
5. Set `NOVA_ASSET_BUCKET` and `NOVA_ASSET_REGION` explicitly. `amplify.yml` still has the previous-account fallback bucket name.
6. Transfer server configuration privately to the new account. Use the same Firebase project; never put service credentials in static files, Git, build logs, or chat. Review `deploy/aws/build-amplify.mjs` runtime-key allowlist against the enabled features before building.
7. Configure a relay and exact new-site origin. Verify the cost before duplicating the existing paid relay.
8. Replace public references to the old primary backend only after a new API origin is actually deployed and tested. Relevant files include `server/shared-backend.mjs`, `server/remote-profile.mjs`, and `api-handlers/login-handoff.js`, plus public client references.
9. Verify account sign-in, profile/coins, game assets, API responses, proxy transport, and private-config 404 behavior at the new HTTPS hostname.
10. Leave the old deployment and Firebase data intact until the new one passes validation. Any custom-domain or old-resource cleanup is a separate step.

This is a handoff checklist, not proof of a completed cloud deployment.
