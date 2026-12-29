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
version = re.search(r"<Version>([\d.]+)</Version>", (wurzel / "src/KupferKino.csproj").read_text("utf-8"))[1]

paket = wurzel / "ausgabe" / f"KupferKino_{version}.zip"
with zipfile.ZipFile(paket, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(wurzel / "ausgabe/KupferKino.dll", "KupferKino.dll")

datei = wurzel / "manifest.json"
manifest = json.loads(datei.read_text("utf-8")) if datei.exists() else [{
    "guid": "6f3c1c52-7d0b-4f0e-9a43-2b8e5f6c7a10",
    "name": "KupferKino",
    "description": "Banner, Welten, Vorschläge, Quiz und Design für KupferKino.",
    "overview": "KupferKino als Plugin",
    "owner": "Garothikal Games",
    "category": "General",
    "versions": [],
}]
alte = [v for v in manifest[0]["versions"] if v["version"] != version]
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
