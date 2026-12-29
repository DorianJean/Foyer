using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Connections.Features;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Foyer;

/// <summary>
/// Stellt die Vorschlagsreihen auf dem Server zusammen und merkt sie sich je Profil.
/// Die Titel kommen über Jellyfins eigene API mit der Anmeldung des Anfragenden,
/// damit Bibliotheksrechte und Jugendschutz immer von Jellyfin selbst geprüft werden.
/// </summary>
[ApiController]
[Authorize]
[Route("Foyer")]
public class VorschlaegeController : ControllerBase
{
    private const int Hoechstens = 5000;
    private static readonly TimeSpan _haltbar = TimeSpan.FromMinutes(10);
    private static readonly HttpClient _http = new(new SocketsHttpHandler { UseProxy = false, AllowAutoRedirect = false, UseCookies = false })
    {
        Timeout = TimeSpan.FromSeconds(60)
    };

    private static readonly JsonSerializerOptions _json = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private static readonly ConcurrentDictionary<Guid, Merker> _merker = new();
    private readonly ILogger<VorschlaegeController> _logger;

    public VorschlaegeController(ILogger<VorschlaegeController> logger) => _logger = logger;

    private static PluginConfiguration Werte => Plugin.Instance!.Configuration;

    /// <summary>Ob das eigene Profil ein Kinderprofil ist. Andere Profile werden nicht verraten.</summary>
    [HttpGet("Profil")]
    public async Task<ActionResult> Profil()
    {
        if (!Benutzer(out var id))
        {
            return Forbid();
        }

        var kinderImHaus = Werte.Kinderprofile.Length > 0;
        var alter = 0;
        if (kinderImHaus && EigeneAdresse() is { } basis)
        {
            alter = await Altersgrenze(new Quelle(basis, Anmeldung(), id), Werte).ConfigureAwait(false);
        }

        return Json(new { kind = IstKind(id), alter, kinderImHaus });
    }

    [HttpGet("Vorschlaege")]
    public async Task<ActionResult> Vorschlaege([FromQuery] bool neu = false)
    {
        if (!Benutzer(out var id))
        {
            return Forbid();
        }

        var basis = EigeneAdresse();
        if (basis is null)
        {
            // Dann rechnet der Browser selbst
            return StatusCode(StatusCodes.Status503ServiceUnavailable);
        }

        var stand = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(Werte)));
        var merker = _merker.GetOrAdd(id, _ => new Merker());
        await merker.Sperre.WaitAsync(HttpContext.RequestAborted).ConfigureAwait(false);
        try
        {
            var alter = DateTime.UtcNow - merker.Zeit;
            var frisch = merker.Inhalt is not null && merker.Stand == stand && alter < _haltbar
                && (!neu || alter < TimeSpan.FromSeconds(5));
            if (!frisch)
            {
                var reihen = await Berechne(new Quelle(basis, Anmeldung(), id), Werte, IstKind(id)).ConfigureAwait(false);
                merker.Inhalt = JsonSerializer.Serialize(new { reihen }, _json);
                merker.Stand = stand;
                merker.Zeit = DateTime.UtcNow;
                RaeumeAuf();
            }

            return Content(merker.Inhalt!, "application/json");
        }
        catch (Exception e) when (e is HttpRequestException or JsonException or TaskCanceledException)
        {
            _logger.LogWarning("Foyer konnte die Vorschläge nicht auf dem Server berechnen: {Grund}", e.Message);
            return StatusCode(StatusCodes.Status503ServiceUnavailable);
        }
        finally
        {
            merker.Sperre.Release();
        }
    }

    // Jellyfin 12 lässt ein mitgeschicktes Alter das Limit des Benutzers überschreiben, statt das strengere zu nehmen.
    // Deshalb schicken wir nie mehr, als Jellyfins Jugendschutz erlaubt. Im Zweifel: ab 0 Jahren.
    private static async Task<int> Altersgrenze(Quelle quelle, PluginConfiguration werte)
    {
        try
        {
            var limit = await quelle.EigenesLimit().ConfigureAwait(false);
            return Math.Max(0, Math.Min(werte.KinderAlter, limit ?? int.MaxValue));
        }
        catch (Exception e) when (e is HttpRequestException or JsonException or TaskCanceledException)
        {
            return 0;
        }
    }

    private string Anmeldung()
    {
        var kopf = Request.Headers.Authorization.ToString();
        return string.IsNullOrEmpty(kopf) ? $"MediaBrowser Token=\"{User.FindFirst("Jellyfin-Token")?.Value}\"" : kopf;
    }

    private static ContentResult Json(object wert)
        => new() { Content = JsonSerializer.Serialize(wert, _json), ContentType = "application/json" };

    private static bool IstKind(Guid id)
        => Werte.Kinderprofile.Any(k => Guid.TryParse(k, out var kind) && kind == id);

    private static void RaeumeAuf()
    {
        foreach (var (id, m) in _merker)
        {
            if (DateTime.UtcNow - m.Zeit > TimeSpan.FromHours(2) && m.Sperre.CurrentCount == 1)
            {
                m.Inhalt = null;
            }
        }
    }

    private bool Benutzer(out Guid id)
        => Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out id) && id != Guid.Empty;

    // Dieselbe Tür, durch die diese Anfrage hereinkam. Nie eine Adresse aus der Anfrage übernehmen.
    private string? EigeneAdresse()
    {
        var verbindung = HttpContext.Connection;
        if (verbindung.LocalPort == 0 || HttpContext.Features.Get<ITlsHandshakeFeature>() is not null)
        {
            return null;
        }

        var ip = verbindung.LocalIpAddress ?? IPAddress.Loopback;
        if (ip.IsIPv4MappedToIPv6)
        {
            ip = ip.MapToIPv4();
        }

        var rechner = ip.AddressFamily == AddressFamily.InterNetworkV6 ? $"[{ip}]" : ip.ToString();
        return $"http://{rechner}:{verbindung.LocalPort}{Request.PathBase}";
    }

    private static async Task<List<Reihe>> Berechne(Quelle quelle, PluginConfiguration werte, bool kind)
    {
        const string Typen = "Movie,Series";
        const int ProReihe = 20;
        var an = werte.Vorschlaege;
        var grenze = kind ? $"&maxOfficialRating={await Altersgrenze(quelle, werte).ConfigureAwait(false)}" : string.Empty;

        var alleTask = quelle.Items($"includeItemTypes={Typen}&imageTypes=Primary&fields=Genres&sortBy=Random&limit={Hoechstens}{grenze}");
        // Jellyfins Altersfilter lässt Titel ohne Freigabe durch, für Kinder fallen sie weg.
        // Ein unerreichbar hohes Mindestalter liefert genau diese (hasParentalRating=false tut es nicht, sobald der Benutzer ein Limit hat).
        var ohneFreigabe = kind
            ? quelle.Items($"includeItemTypes={Typen}&minOfficialRating=999&enableImages=false&enableUserData=false")
            : Task.FromResult(new List<Titel>());
        var videos = an.Familienvideos
            ? quelle.Versuche($"includeItemTypes=Video&imageTypes=Primary&sortBy=Random&limit={ProReihe}") : Leer();
        var alben = an.Musik
            ? quelle.Versuche($"includeItemTypes=MusicAlbum&imageTypes=Primary&sortBy=Random&limit={ProReihe}") : Leer();
        var gesehenZuletzt = an.WeilGesehen
            ? quelle.Versuche($"includeItemTypes={Typen}&isPlayed=true&sortBy=DatePlayed&sortOrder=Descending&limit=2{grenze}") : Leer();
        await Task.WhenAll(alleTask, ohneFreigabe, videos, alben, gesehenZuletzt).ConfigureAwait(false);

        var gesperrt = ohneFreigabe.Result.Select(t => t.Id).ToHashSet();
        var alle = alleTask.Result.Where(t => t.HatBild && !gesperrt.Contains(t.Id)).ToList();
        var filme = alle.Where(t => t.Type == "Movie").ToList();
        var reihen = new List<Reihe>();

        void Dazu(string art, string? wert, IEnumerable<Titel> titel, string form = "", int mindestens = 4)
        {
            var liste = titel.Take(ProReihe).ToList();
            if (liste.Count >= mindestens)
            {
                reihen.Add(new Reihe(art, wert, form, liste.Select(t => t.Knapp()).ToList()));
            }
        }

        var erlaubt = kind ? alle.Select(t => t.Id).ToHashSet() : null;
        foreach (var letzter in gesehenZuletzt.Result.Where(t => !gesperrt.Contains(t.Id)))
        {
            var aehnlich = await quelle.Aehnliche(letzter.Id).ConfigureAwait(false);
            Dazu("weil", letzter.Name, aehnlich.Where(t => t.HatBild && !t.Gesehen && (erlaubt is null || erlaubt.Contains(t.Id))));
        }

        // Genres nach Häufigkeit, oder die Wunschliste
        var nachGenre = alle.SelectMany(t => (t.Genres ?? []).Distinct().Select(g => (g, t)))
            .GroupBy(p => p.g, p => p.t).ToDictionary(g => g.Key, g => g.ToList());
        var wunsch = werte.Genres.Length > 0;
        var genres = new Queue<string>((wunsch
            ? werte.Genres.Select(w => nachGenre.Keys.FirstOrDefault(g => string.Equals(g, w, StringComparison.OrdinalIgnoreCase))).OfType<string>()
            : nachGenre.Where(g => g.Value.Count >= 4).OrderByDescending(g => g.Value.Count).Select(g => g.Key)).Take(Math.Max(0, werte.GenreReihen)));

        void GenreReihe()
        {
            if (genres.TryDequeue(out var g))
            {
                Dazu("genre", g, Mische(nachGenre[g]), mindestens: wunsch ? 1 : 4);
            }
        }

        if (an.Ungesehen)
        {
            Dazu("ungesehen", null, Mische(filme.Where(t => !t.Gesehen)));
        }

        if (an.Serien)
        {
            Dazu("serien", null, Mische(alle.Where(t => t.Type == "Series")), mindestens: 1);
        }

        GenreReihe();
        Dazu("heimvideos", null, videos.Result.Where(t => t.HatBild), "quer", 1);
        if (an.TopBewertet && !kind)
        {
            Dazu("top", null, filme.Where(t => t.CommunityRating >= 7.5).OrderByDescending(t => t.CommunityRating));
        }

        GenreReihe();
        Dazu("musik", null, alben.Result.Where(t => t.HatBild), "quadrat", 1);
        if (an.Kurz && !kind)
        {
            Dazu("kurz", null, Mische(filme.Where(t => t.RunTimeTicks is > 0 and <= 60000000000)));
        }

        GenreReihe();
        if (an.Jahrzehnt && !kind)
        {
            var zeiten = filme.Where(t => t.ProductionYear > 0).GroupBy(t => t.ProductionYear!.Value / 10 * 10).Where(g => g.Count() >= 4).ToArray();
            if (zeiten.Length > 0)
            {
                var zeit = zeiten[Random.Shared.Next(zeiten.Length)];
                Dazu("jahrzehnt", zeit.Key.ToString(System.Globalization.CultureInfo.InvariantCulture), Mische(zeit));
            }
        }

        if (an.Nochmal)
        {
            Dazu("nochmal", null, Mische(filme.Where(t => t.Gesehen)));
        }

        while (genres.Count > 0)
        {
            GenreReihe();
        }

        return reihen;
    }

    private static Task<List<Titel>> Leer() => Task.FromResult(new List<Titel>());

    private static Titel[] Mische(IEnumerable<Titel> titel)
    {
        var liste = titel.ToArray();
        Random.Shared.Shuffle(liste);
        return liste;
    }

    private sealed class Merker
    {
        public SemaphoreSlim Sperre { get; } = new(1, 1);

        public string? Inhalt { get; set; }

        public string Stand { get; set; } = string.Empty;

        public DateTime Zeit { get; set; }
    }

    private sealed record Quelle(string Basis, string Anmeldung, Guid Benutzer)
    {
        public Task<List<Titel>> Items(string frage)
            => Hole($"/Items?userId={Benutzer:N}&recursive=true&enableTotalRecordCount=false&imageTypeLimit=1&enableImageTypes=Primary&{frage}");

        public async Task<int?> EigenesLimit()
            => (await Lies<Konto>($"/Users/{Benutzer:N}").ConfigureAwait(false))?.Policy?.MaxParentalRating;

        // Fehlt eine Nebenabfrage, entfällt nur ihre Reihe
        public async Task<List<Titel>> Versuche(string frage)
        {
            try
            {
                return await Items(frage).ConfigureAwait(false);
            }
            catch (HttpRequestException)
            {
                return [];
            }
        }

        public async Task<List<Titel>> Aehnliche(string id)
        {
            try
            {
                return await Hole($"/Items/{Uri.EscapeDataString(id)}/Similar?userId={Benutzer:N}&limit=30").ConfigureAwait(false);
            }
            catch (HttpRequestException)
            {
                return [];
            }
        }

        private async Task<List<Titel>> Hole(string weg)
            => (await Lies<Liste>(weg).ConfigureAwait(false))?.Items ?? [];

        private async Task<T?> Lies<T>(string weg)
        {
            using var anfrage = new HttpRequestMessage(HttpMethod.Get, Basis + weg);
            anfrage.Headers.TryAddWithoutValidation("Authorization", Anmeldung);
            using var antwort = await _http.SendAsync(anfrage, HttpCompletionOption.ResponseHeadersRead).ConfigureAwait(false);
            antwort.EnsureSuccessStatusCode();
            using var strom = await antwort.Content.ReadAsStreamAsync().ConfigureAwait(false);
            return await JsonSerializer.DeserializeAsync<T>(strom).ConfigureAwait(false);
        }
    }

    private sealed record Rechte(int? MaxParentalRating);

    private sealed record Konto(Rechte? Policy);

    private sealed record Liste(List<Titel>? Items);

    private sealed record Reihe(
        [property: JsonPropertyName("art")] string Art,
        [property: JsonPropertyName("wert")] string? Wert,
        [property: JsonPropertyName("form")] string Form,
        [property: JsonPropertyName("items")] List<Titel> Items);

    private sealed record Nutzung(bool Played);

    private sealed record Titel
    {
        public string Id { get; init; } = string.Empty;

        public string? ServerId { get; init; }

        public string? Type { get; init; }

        public string? MediaType { get; init; }

        public string? Name { get; init; }

        public Dictionary<string, string>? ImageTags { get; init; }

        public string[]? Genres { get; init; }

        public double? CommunityRating { get; init; }

        public int? ProductionYear { get; init; }

        public long? RunTimeTicks { get; init; }

        public Nutzung? UserData { get; init; }

        [JsonIgnore]
        public bool HatBild => ImageTags?.ContainsKey("Primary") == true;

        [JsonIgnore]
        public bool Gesehen => UserData?.Played == true;

        // Nur was eine Karte braucht
        public Titel Knapp() => new()
        {
            Id = Id, ServerId = ServerId, Type = Type, MediaType = MediaType, Name = Name,
            ImageTags = new() { ["Primary"] = ImageTags!["Primary"] }
        };
    }
}
