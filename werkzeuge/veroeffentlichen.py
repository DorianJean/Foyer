"""Packt das gebaute Plugin und trägt die neue Version in manifest.json ein.

Aufruf: python werkzeuge/veroeffentlichen.py BESITZER/REPOSITORY
"""
import hashlib
import json
import re
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

wurzel = Path(__file__).resolve().parent.parent
repo = sys.argv[1]
version = re.search(r"<Version>([\d.]+)</Version>", (wurzel / "src/Foyer.csproj").read_text("utf-8"))[1]

paket = wurzel / "ausgabe" / f"Foyer_{version}.zip"
with zipfile.ZipFile(paket, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(wurzel / "ausgabe/Foyer.dll", "Foyer.dll")

datei = wurzel / "manifest.json"
manifest = json.loads(datei.read_text("utf-8")) if datei.exists() else [{"versions": []}]
# Die Kennung (guid) nie ändern: daran erkennt Jellyfin das Plugin wieder
manifest[0].update({
    "guid": "6f3c1c52-7d0b-4f0e-9a43-2b8e5f6c7a10",
    "name": "Foyer",
    "description": "A cinema-style home screen for Jellyfin: banner, worlds, suggestions, movie quiz and themes. German and English.",
    "overview": "A cinema-style home screen",
    "owner": "Garothikal Games",
    "category": "General",
})
alte = [v for v in manifest[0]["versions"] if v["version"] != version and "/Foyer_" in v["sourceUrl"]]
manifest[0]["versions"] = [{
    "version": version,
    "changelog": (wurzel / "aenderungen.txt").read_text("utf-8").strip(),
    "targetAbi": "12.0.0.0",
    "sourceUrl": f"https://github.com/{repo}/releases/download/v{version}/{paket.name}",
    "checksum": hashlib.md5(paket.read_bytes()).hexdigest(),
    "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
}] + alte[:9]
datei.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf-8")
print(paket)
