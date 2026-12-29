using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Foyer;

/// <summary>
/// Hängt Script und CSS beim Ausliefern an Jellyfins Startseite an.
/// Auf der Festplatte wird nichts verändert, deshalb übersteht das jedes Update.
/// </summary>
public class WebEinbau : IStartupFilter
{
    private const string Ordner = "/web/foyer/";
    private static readonly JsonSerializerOptions _json = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    private static readonly byte[] _script = Lade("Foyer.foyer.js");
    private static readonly byte[] _design = Lade("Foyer.design.css");
    private static readonly byte[] _funktionen = Lade("Foyer.funktionen.css");
    private static readonly string _stand = Kennung([.. _script, .. _design, .. _funktionen]);

    // Einmal beim Start gepackt, danach kostet jeder Abruf nichts mehr
    private static readonly Dictionary<string, byte[]> _gepackt = new()
    {
        ["foyer.js"] = Packe(_script),
        ["design.css"] = Packe(_design),
        ["funktionen.css"] = Packe(_funktionen)
    };

    private readonly ILogger<WebEinbau> _logger;

    public WebEinbau(ILogger<WebEinbau> logger) => _logger = logger;

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(Bearbeite);
        next(app);
    };

    private static PluginConfiguration Werte => Plugin.Instance?.Configuration ?? new PluginConfiguration();

    private static byte[] Packe(byte[] inhalt)
    {
        using var ziel = new MemoryStream();
        using (var gzip = new GZipStream(ziel, CompressionLevel.SmallestSize))
        {
            gzip.Write(inhalt);
        }

        return ziel.ToArray();
    }

    private static string Kennung(byte[] inhalt) => Convert.ToHexString(SHA256.HashData(inhalt))[..12];

    private static void Typ(HttpContext context, string typ, bool dauerhaft)
    {
        context.Response.ContentType = typ + "; charset=utf-8";
        context.Response.Headers.CacheControl = dauerhaft ? "public, max-age=31536000, immutable" : "no-store";
    }

    private static byte[] Lade(string name)
    {
        using var quelle = typeof(WebEinbau).Assembly.GetManifestResourceStream(name)
            ?? throw new InvalidOperationException("Datei fehlt im Plugin: " + name);
        using var ziel = new MemoryStream();
        quelle.CopyTo(ziel);
        return ziel.ToArray();
    }

    private async Task Bearbeite(HttpContext context, RequestDelegate next)
    {
        var pfad = context.Request.Path.Value ?? string.Empty;
        if (!HttpMethods.IsGet(context.Request.Method))
        {
            await next(context).ConfigureAwait(false);
            return;
        }

        var stelle = pfad.IndexOf(Ordner, StringComparison.OrdinalIgnoreCase);
        if (stelle >= 0)
        {
            await SendeDatei(context, pfad[(stelle + Ordner.Length)..]).ConfigureAwait(false);
            return;
        }

        if (pfad.EndsWith("/web/", StringComparison.OrdinalIgnoreCase)
            || pfad.EndsWith("/web/index.html", StringComparison.OrdinalIgnoreCase))
        {
            await SendeStartseite(context, next).ConfigureAwait(false);
            return;
        }

        await next(context).ConfigureAwait(false);
    }

    private static async Task SendeDatei(HttpContext context, string name)
    {
        byte[] inhalt;
        switch (name)
        {
            case "foyer.js":
                Typ(context, "text/javascript", true);
                inhalt = _script;
                break;
            case "design.css":
                Typ(context, "text/css", true);
                inhalt = _design;
                break;
            case "funktionen.css":
                Typ(context, "text/css", true);
                inhalt = _funktionen;
                break;
            case "farben.css":
                // Die Adresse enthält eine Kennung des Inhalts, siehe Ergaenze
                Typ(context, "text/css", true);
                inhalt = Encoding.UTF8.GetBytes(Farben.Css(Werte));
                break;
            case "einstellungen.js":
                Typ(context, "text/javascript", false);
                var knoten = JsonSerializer.SerializeToNode(Werte, _json)!.AsObject();
                knoten.Remove("logo"); // steckt schon in farben.css
                knoten.Remove("kinderprofile"); // diese Datei ist ohne Anmeldung lesbar
                knoten.Remove("kinderAlter");
                inhalt = Encoding.UTF8.GetBytes("window.FoyerEinstellungen=" + knoten.ToJsonString() + ";");
                break;
            default:
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return;
        }

        context.Response.Headers.Vary = "Accept-Encoding";
        if (_gepackt.TryGetValue(name, out var gepackt)
            && context.Request.Headers.AcceptEncoding.ToString().Contains("gzip", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.Headers.ContentEncoding = "gzip";
            inhalt = gepackt;
        }

        context.Response.ContentLength = inhalt.Length;
        await context.Response.Body.WriteAsync(inhalt, context.RequestAborted).ConfigureAwait(false);
    }

    private async Task SendeStartseite(HttpContext context, RequestDelegate next)
    {
        // Unkomprimiert und vollständig anfordern, sonst lässt sich die Seite nicht ergänzen
        var kopf = context.Request.Headers;
        kopf.Remove("Accept-Encoding");
        kopf.Remove("If-None-Match");
        kopf.Remove("If-Modified-Since");
        kopf.Remove("Range");

        var original = context.Response.Body;
        using var puffer = new MemoryStream();
        context.Response.Body = puffer;
        try
        {
            await next(context).ConfigureAwait(false);
        }
        finally
        {
            context.Response.Body = original;
        }

        var inhalt = puffer.ToArray();
        var istHtml = context.Response.ContentType?.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) == true;
        if (context.Response.StatusCode == StatusCodes.Status200OK && istHtml && !context.Response.HasStarted)
        {
            var neu = Ergaenze(Encoding.UTF8.GetString(inhalt));
            if (neu is null)
            {
                _logger.LogWarning("Foyer konnte die Startseite nicht ergänzen, sie bleibt unverändert.");
            }
            else
            {
                inhalt = Encoding.UTF8.GetBytes(neu);
                context.Response.Headers.Remove("ETag");
                context.Response.Headers.Remove("Last-Modified");
                context.Response.Headers.Remove("Accept-Ranges");
                context.Response.Headers.CacheControl = "no-cache";
                context.Response.ContentLength = inhalt.Length;
            }
        }

        if (inhalt.Length > 0)
        {
            await original.WriteAsync(inhalt, context.RequestAborted).ConfigureAwait(false);
        }
    }

    internal static string? Ergaenze(string html)
    {
        var ende = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        if (ende < 0)
        {
            return null;
        }

        // Das CSS steht im body, damit es nach Jellyfins eigenen Stilen gilt
        var werte = Werte;
        var farben = Kennung(Encoding.UTF8.GetBytes(Farben.Css(werte)));
        var zusatz = (werte.Design ? $"<link rel=\"stylesheet\" href=\"foyer/design.css?v={_stand}\">" : string.Empty)
            + $"<link rel=\"stylesheet\" href=\"foyer/farben.css?v={farben}\">"
            + $"<link rel=\"stylesheet\" href=\"foyer/funktionen.css?v={_stand}\">"
            + "<script defer src=\"foyer/einstellungen.js\"></script>"
            + $"<script defer src=\"foyer/foyer.js?v={_stand}\"></script>";
        return html.Insert(ende, zusatz);
    }
}
