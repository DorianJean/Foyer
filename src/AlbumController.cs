using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Foyer;

/// <summary>Merkt sich je Profil, welche Sticker schon im Sammelalbum kleben.</summary>
[ApiController]
[Authorize]
[Route("Foyer/Album")]
public class AlbumController : ControllerBase
{
    private const int Hoechstens = 20000;
    private static readonly object _sperre = new();

    private static string Datei => Path.Combine(Path.GetDirectoryName(Plugin.Instance!.ConfigurationFilePath)!, "Foyer.alben.json");

    [HttpGet]
    public ActionResult Hole()
    {
        if (!Benutzer(out var id))
        {
            return Forbid();
        }

        lock (_sperre)
        {
            return Antwort(Lies().GetValueOrDefault(id));
        }
    }

    [HttpPost]
    public ActionResult KlebeEin([FromBody] string[] sticker)
    {
        if (!Benutzer(out var id))
        {
            return Forbid();
        }

        lock (_sperre)
        {
            var alben = Lies();
            var album = alben.GetValueOrDefault(id) ?? [];
            foreach (var s in sticker.Take(Hoechstens))
            {
                if (Guid.TryParse(s, out var titel) && album.Count < Hoechstens)
                {
                    album.Add(titel.ToString("N"));
                }
            }

            alben[id] = album;
            var neu = Datei + ".neu";
            System.IO.File.WriteAllText(neu, JsonSerializer.Serialize(alben));
            System.IO.File.Move(neu, Datei, true);
            return Antwort(album);
        }
    }

    private static ContentResult Antwort(HashSet<string>? album)
        => new() { Content = JsonSerializer.Serialize(new { eingeklebt = album }), ContentType = "application/json" };

    private static Dictionary<string, HashSet<string>> Lies()
    {
        if (!System.IO.File.Exists(Datei))
        {
            return new();
        }

        try
        {
            return JsonSerializer.Deserialize<Dictionary<string, HashSet<string>>>(System.IO.File.ReadAllText(Datei)) ?? new();
        }
        catch (JsonException)
        {
            // Beschädigt: zur Seite legen statt überschreiben
            System.IO.File.Move(Datei, Datei + ".defekt", true);
            return new();
        }
    }

    private bool Benutzer(out string id)
    {
        id = string.Empty;
        if (!Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out var g) || g == Guid.Empty)
        {
            return false;
        }

        id = g.ToString("N");
        return true;
    }
}
