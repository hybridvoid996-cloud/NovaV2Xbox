# Music sharing and public profile imports

Songs can be shared with the player’s Share button; playlist pages include Share playlist. Sharing creates a snapshot of at most 200 normalized songs. Links open `/music.html?share=…`, require a Nova sign-in, and let the recipient listen or save their own copy. Private library records are never exposed by a share. Repeated friend sends update the same Nova Bot card. Sending requires reciprocal Nova friendship and is limited to ten requests per minute.

The person button inside music search looks up an exact Spotify username or a public Spotify/Apple Music profile URL. The backend fetches the allowlisted public page; playlist cover images use Nova’s image relay. Saved profile choices are device-local bookmarks, not external account sessions. Imported playlists and liked songs use the normal cloud-saved Nova library.

Only playlists exposed by a provider’s public page can be listed. Pages may expose only part of the collection (Spotify currently exposes ten on its own public profile). Import results explicitly report partial metadata and skipped unmatched songs. Large imports remain numbered 200-song playlists. Import to Liked Songs is limited to the existing 200-song capacity.

This does not authenticate to Spotify or Apple Music and cannot retrieve private libraries, liked songs, listening history or favorite artists from a username. Those require official account authorization and developer credentials. Public profile pages that do not expose readable playlists fall back to the existing direct public playlist-link import. A proxy does not grant access to private information or paid audio.

Validation: music sharing snapshots, recipient isolation, friend/block checks, malformed URL rejection, ordered atomic imports, existing library/party regressions; local sample UI checks for Send, public profile lookup, import destination and Keep playlist. No real friends were messaged during verification.
