# RobloxWebport investigation — November 22, 2026

Source: https://github.com/Rubiks-Head/RobloxWebport

Status: initial RubiksHead investigation below; superseded locally by the Webblox test described next.

## Successful local Webblox test

On November 22, the user reported successful gameplay and supplied a screenshot of a rendered live Roblox game. This confirms the local test beyond the server-only checks below; it does not verify a public deployment or every Roblox experience.

- Alternative source: https://github.com/x8rr/webblox-built
- Complete engine package: `version-f807b21caba84809`, including all 2,867 metadata content files and pinned flags.
- Transport dependency updated from upstream's epoxy-transport 3.0.1 to patched 3.0.2 in the local checkout.
- Nova's local `/blox/` adapter uses the existing same-origin Wisp relay and cross-origin isolation headers.
- Local sign-in uses Roblox in Nova's proxy browser, then imports that same-origin session inside the client. The Nova form does not request pasted session cookies.
- Added an owner/admin Home shortcut, visible only when the engine status reports ready; opens a separate top-level tab.
- Prototype host and engine files still reside in the ignored research checkout. Packaging and public hosting remain outstanding; nothing has been published.

## What was verified

- Cloned the source into the ignored `.codex-research/robloxWebport` directory.
- The client source builds with Node 24.20.0.
- All three upstream relay frame-decoder tests pass.
- Created an isolated Python environment with aioquic for the transport bridge.
- Started the HTTPS server on loopback port 9989 and the WebTransport listener on loopback only.
- `/pg`, `/play?id=189707`, and `/webclient/engine.json` return HTTP 200 locally. These checks do not prove gameplay.
- Roblox's `WebClientApp` version endpoint returns upload `version-1ef59424f70d4932`.
- Downloaded the corresponding WebClient.wasm (102,268,042 decoded bytes), WebClient.js and WasmPlayer.js using the upstream fetch script with `RBX_BINARY_TYPE=WebClientApp`.

## Remaining blockers

- The upstream fetch script gets HTTP 403 for WasmLoader.js and WebClient.metadata.json from the same versioned package. The repository's staged metadata is not verified against the downloaded engine, and the full content/shader tree is absent.
- The upstream example configuration contains comments despite being parsed as JSON. A valid local configuration was supplied with server-default authentication disabled.
- There is no authenticated Roblox session in this test server. Its current login method expects a Roblox session cookie through its local form, rather than a standard Roblox sign-in redirect. No account cookies were read, copied or requested through chat.
- Live joining, replication, rendering and controls remain untested. A listening relay or HTTP 200 must not be presented as a playable integration.

## Integration requirements

This is a self-hosted browser engine plus an HTTPS/API service and Python QUIC relay, not an iframe-only provider. A public Nova integration needs an appropriate persistent relay host, a complete matching engine package, isolated per-user authentication, and successful gameplay testing. Do not use one owner account as a shared credential for Nova users.

No Roblox top-bar icon was added because the requested working-gameplay condition has not been met. No changes were published.

The local checkout, environment, generated certificates and downloaded engine are excluded from Git. They must not be included in Nova's public assets or deployment bundle.
