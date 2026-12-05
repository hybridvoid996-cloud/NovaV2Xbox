# DuckMath catalog import

Source: https://duckmath.org/ (public catalog bundled with its current site).

Imported 321 distinct, publicly listed game entries with downloaded raster covers. Skipped 146 duplicate title or resolved-game matches, 12 unlisted entries and four service/hub pages. Existing Nova entries were preserved.

All imported game entry pages and cover downloads returned successfully during import. For 208 DuckMath-hosted ad wrappers, the actual linked `index.html` game entry was separately checked and used instead. Games launch through Nova's existing player/proxy; game binaries remain on their original hosts. Network and upstream availability still apply.

`source-catalog.json` preserves the source metadata; `import-report.json` records every addition and skip. The repeatable importer is `scripts/import-duckmath.mjs`. IDs and addition dates are assigned through Nova's normal catalogs. No source JavaScript is executed by the importer.

Validation: catalog coverage, unique IDs, checked HTTPS entries, local cover files, addition dates, reviewed duplicate aliases, and Nova library sorting tests. Golf Orbit reached its gameplay screen and Math Duck reached its title screen in the Nova player. This is not a claim that all 321 games were individually played through.
