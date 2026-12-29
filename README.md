# Foyer

A cinema-style home screen for [Jellyfin](https://jellyfin.org). *[Deutsche Anleitung](#deutsch)*

- Banner that starts with what you were watching
- Profile selection with movie backdrops
- Worlds: a page for each franchise or collection, with progress
- Suggestion and genre rows, "Surprise me", NEW and 4K badges
- Trailers in the banner (local trailer files only, never streamed from the internet)
- Sticker album: every watched movie or finished show is a sticker, packs to tear open, four rarities, sparkling complete pages
- Kids profiles: larger tiles, no trailers, only age-appropriate suggestions
- Movie quiz with a leaderboard shared by all profiles
- Your own name, logo and colors, seasonal designs, optional intro
- Live preview in the settings, designs can be exported and shared as a file
- English, German, French and Spanish

## Requirements

- Jellyfin 12 or newer. Tested with the web interfaces of 12.4 and 13.0 (development version).
- Works in the browser and in apps that use the web interface. Native apps such as Android TV are not changed.

## Install

1. In Jellyfin, open **Dashboard → Plugins → Repositories** and add:

   ```
   https://raw.githubusercontent.com/DorianJean/Foyer/main/manifest.json
   ```

2. Install **Foyer** from the catalog and restart Jellyfin.
3. Reload the page. Settings: **Dashboard → Plugins → Foyer**.

Foyer adds its script while Jellyfin serves the page. No Jellyfin files are changed. To remove it, uninstall the plugin and restart.

## Kids profiles

A kids profile changes what Foyer *suggests*. It is not a lock: search and libraries are unchanged. Set up parental control in Jellyfin as well (**Dashboard → Users**). Foyer never shows more than that limit allows. Titles without an age rating are left out, except home videos and music.

## Trailers

Foyer plays local trailers that Jellyfin has found, for example `Movie (2020)/Movie (2020)-trailer.mp4`. MP4 and WebM work in most browsers. Trailers are not transcoded.

## Privacy

Foyer contacts no external servers. The leaderboard is stored on your server. Each browser keeps the last home screen of a profile (titles and progress) for a fast start.

## Deutsch

Foyer macht aus der Startseite von Jellyfin ein Kino: Banner, Welten, Vorschläge, Film-Quiz und eigenes Design.

1. In Jellyfin unter **Dashboard → Plugins → Repositories** die Adresse von oben hinzufügen.
2. **Foyer** im Katalog installieren und Jellyfin neu starten.
3. Name, Logo, Farben und Reihen unter **Dashboard → Plugins → Foyer** einstellen.

### Neue Version veröffentlichen

1. Geänderte Dateien hochladen.
2. In `src/Foyer.csproj` die `<Version>` erhöhen und `aenderungen.txt` anpassen.

GitHub baut das Plugin dann selbst und trägt es in `manifest.json` ein.

## License

Copyright (C) 2026 Garothikal Games. Licensed under the GNU General Public License v3.0, see LICENSE.

Foyer is not an official Jellyfin project.
