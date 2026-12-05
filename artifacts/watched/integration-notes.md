# Watched integration — 23 November 2026

Local changes only; not published.

## Verified
- Watched lists 125 channels in its signed-in browser guide, including channels, sports, news, entertainment and kids.
- Movie route /movie/{TMDB ID}; TV /tv/{TMDB ID}?s={season}&e={episode}.
- The Rings of Power S1 E1 advanced to 46 seconds on the original provider; paused after testing.
- Nova loaded 527 Nocturne guide entries with programme metadata.
- Nova proxy opens Watched and its normal registration UI.

## Blocking result
- Live schedule and playback-catalog endpoints return 401 without a provider session.
- A single requested disposable registration was attempted through the normal UI, using an example.invalid email. It did not succeed: provider reported it could not confirm the user is a person. No account was confirmed created.
- Watched VOD also invokes Cloudflare Turnstile. Proxied testing produced Turnstile 300010 and never reached video playback.
- No CAPTCHA or access control was bypassed. No account password, session cookie or signed lease is stored in these files.

## Implementation
- Watched appears as an explicitly selectable movie/TV provider; it is excluded from automatic recovery until verification works, preventing delays to working providers.
- Live TV has an in-proxy connection and combines authenticated Watched schedule metadata with Nocturne in one searchable, provider-filtered guide. Authenticated schedule import and Watched Live playback remain unverified because registration is blocked.
- Stream URLs remain in the provider player; fresh lease requests and media all pass through Nova's existing proxy. Nova controls attach only once a real media element is ready.
- Schedule parser removes lease/account data, supports split/referenced Flight rows, and preserves canonical channel selection identities.

A supported Watched embedding/API or a functioning normal provider login through the proxy is needed before claiming full Watched support.
