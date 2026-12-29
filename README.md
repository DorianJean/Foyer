# KupferKino

Jellyfin-Plugin mit Film-Banner, Welten, Vorschlagsreihen, Film-Quiz und eigenem Design.
Läuft mit Jellyfin 13 (Entwicklerversion). Die Oberfläche ist deutsch.

## Installieren

In Jellyfin unter **Dashboard → Plugins → Repositories** diese Adresse hinzufügen:

```
https://raw.githubusercontent.com/DorianJean/KupferKino/main/manifest.json
```

Danach **KupferKino** im Katalog installieren und Jellyfin neu starten.

## Neue Version veröffentlichen

1. Geänderte Dateien hochladen.
2. In `src/KupferKino.csproj` die `<Version>` erhöhen.
3. In `aenderungen.txt` eintragen, was neu ist.

GitHub baut das Plugin dann selbst und trägt es in `manifest.json` ein.

Kein offizielles Jellyfin-Projekt.
