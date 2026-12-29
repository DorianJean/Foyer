using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Foyer;

/// <summary>Gemeinsame Quiz-Bestenliste für alle Profile und Geräte.</summary>
[ApiController]
[Authorize]
[Route("Foyer/Bestenliste")]
public class BestenlisteController : ControllerBase
{
    private static readonly object _sperre = new();

    // Neben den Einstellungen, damit die Liste Aktualisierungen des Plugins übersteht
    private static string Datei => Path.Combine(Path.GetDirectoryName(Plugin.Instance!.ConfigurationFilePath)!, "Foyer.bestenliste.json");

    // Frühere Fassungen legten die Liste in einem eigenen Ordner neben den Plugins ab
    private static string? AlteDatei()
    {
        var plugins = Path.GetDirectoryName(Path.GetDirectoryName(Datei)!);
        return Directory.Exists(plugins)
            ? Directory.EnumerateDirectories(plugins).Select(o => Path.Combine(o, "bestenliste.json")).FirstOrDefault(System.IO.File.Exists)
            : null;
    }

    [HttpGet]
    public ActionResult<IEnumerable<Eintrag>> Hole()
    {
        lock (_sperre)
        {
            return Ok(Sortiert(Lies()));
        }
    }

    [HttpPost]
    public ActionResult<IEnumerable<Eintrag>> Melde([FromQuery] int punkte)
    {
        // Das Profil kommt aus der Anmeldung, nicht aus der Anfrage
        var id = User.FindFirst("Jellyfin-UserId")?.Value;
        if (string.IsNullOrEmpty(id) || !Guid.TryParse(id, out var benutzer) || benutzer == Guid.Empty)
        {
            return Forbid();
        }

        if (punkte < 0 || punkte > 100000)
        {
            return BadRequest();
        }

        lock (_sperre)
        {
            var liste = Lies();
            var schluessel = benutzer.ToString("N");
            liste.TryGetValue(schluessel, out var bisher);
            if (bisher is null || punkte > bisher.Punkte)
            {
                liste[schluessel] = new Eintrag(User.FindFirst(ClaimTypes.Name)?.Value ?? "?", punkte, DateTime.UtcNow);
                Directory.CreateDirectory(Path.GetDirectoryName(Datei)!);
                var neu = Datei + ".neu";
                System.IO.File.WriteAllText(neu, JsonSerializer.Serialize(liste));
                System.IO.File.Move(neu, Datei, true);
            }

            return Ok(Sortiert(liste));
        }
    }

    private static Eintrag[] Sortiert(Dictionary<string, Eintrag> liste)
        => liste.Values.OrderByDescending(e => e.Punkte).Take(10).ToArray();

    private static Dictionary<string, Eintrag> Lies()
    {
        try
        {
            var datei = System.IO.File.Exists(Datei) ? Datei : AlteDatei();
            if (datei is not null)
            {
                return JsonSerializer.Deserialize<Dictionary<string, Eintrag>>(System.IO.File.ReadAllText(datei)) ?? new();
            }
        }
        catch (JsonException)
        {
            // Beschädigte Datei: neu anfangen
        }

        return new();
    }
}

public record Eintrag(string Name, int Punkte, DateTime Datum);
