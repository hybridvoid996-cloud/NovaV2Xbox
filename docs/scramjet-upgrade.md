# Scramjet upgrade — November 30, 2026

Nova now pins Scramjet **2.1.0**, controller **0.1.0**, and utils **0.1.0**. Only these three installed dependency versions changed. Wisp and libcurl remain on the existing tested versions.

## Integration changes

- Adapted the blob, postMessage and worker XHR patches to the stable bundle.
- Kept Nova's event identity, inherited frame URL, text access, history, AudioWorklet, WebSocket ordering and controller blob fixes.
- Recognize the stable release's native-eval closure; the older eval patch is no longer needed on 2.1.0.
- Pass synchronous XHR flags through `scramjetConfig`, separately from controller route configuration.
- Use one cache revision for runtime scripts, injection, WASM and service worker startup. Updated the connection loader references in Nova's entry pages.
- Validate all compatibility patches before the build replaces served dependency bundles.

## Verification

Rebuilt proxy assets with `node scripts/build-connection.mjs`; checked generated JavaScript syntax. All **48** focused automated tests passed, covering proxy hooks, service worker replacement/recovery, Wisp upgrades, transport reconnection, private proxy isolation, Roblox request handling, movie audio and captions.

Browser checks using the actual Nova connection passed: proxied URL, listener identity, saved eval, history, relative fetch, same-frame blob bytes, blob worker, worker synchronous XHR, cookies, storage, srcdoc message origin and native-parent messages. Reopening the check page created a working new connection with no captured errors.

Also verified external page loading and Google search through the proxy, normal navigation through Nova Search, Retro Bowl's save screen, and Slope's Unity loading, menu and Play input. Monkey Mart's native route still opens independently of the proxy.

These checks do not prove every third-party site works. Authenticated provider playback and Roblox login/CAPTCHA completion were not exercised with the user's credentials; site-side challenges and restrictions remain outside the scope of this upgrade.

## Recovery and local artifacts

The pre-upgrade packages, dependency pins, served proxy assets and integration files are backed up in `.codex-research/scramjet-backup-20261130/`. Compatibility browser fixtures were archived in `.codex-research/scramjet-upgrade-verification-20261130/` and removed from served files.

If a rollback becomes necessary, restore the matching three old packages, package manifests and proxy integration/bundles from that backup together. Do not mix old and new controller/core files. Preserve subsequent application changes when restoring individual entry-page cache keys. No proxy storage or user sessions were cleared during the upgrade.

Reload open Nova tabs to pick up the matching runtime files.
