using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace KupferKino;

/// <summary>
/// Hängt Script und CSS beim Ausliefern an Jellyfins Startseite an.
/// Auf der Festplatte wird nichts verändert, deshalb übersteht das jedes Update.
/// </summary>
public class WebEinbau : IStartupFilter
{
    private const string Ordner = "/web/kupferkino/";
    private static readonly JsonSerializerOptions _json = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    private static readonly byte[] _script = Lade("KupferKino.kupferkino.js");
    private static readonly byte[] _css = Lade("KupferKino.kupferkino.css");
    private static readonly string _stand = Convert.ToHexString(SHA256.HashData([.. _script, .. _css]))[..12];
    private readonly ILogger<WebEinbau> _logger;

    public WebEinbau(ILogger<WebEinbau> logger) => _logger = logger;

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(Bearbeite);
        next(app);
    };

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
            case "kupferkino.js":
                context.Response.ContentType = "text/javascript; charset=utf-8";
                context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                inhalt = _script;
                break;
            case "kupferkino.css":
                context.Response.ContentType = "text/css; charset=utf-8";
                context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                inhalt = _css;
                break;
            case "einstellungen.js":
                context.Response.ContentType = "text/javascript; charset=utf-8";
                context.Response.Headers.CacheControl = "no-store";
                var werte = Plugin.Instance?.Configuration ?? new PluginConfiguration();
                inhalt = Encoding.UTF8.GetBytes("window.KupferKinoEinstellungen=" + JsonSerializer.Serialize(werte, _json) + ";");
                break;
            default:
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return;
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
                _logger.LogWarning("KupferKino konnte die Startseite nicht ergänzen, sie bleibt unverändert.");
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
        // Rest des früheren Einbaus per Terminal-Befehl
        html = html.Replace("<script defer src=\"kupferkino.js\"></script>", string.Empty, StringComparison.Ordinal);
        var ende = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        if (ende < 0)
        {
            return null;
        }

        // Das CSS steht im body, damit es nach Jellyfins eigenen Stilen gilt
        var zusatz = $"<link rel=\"stylesheet\" href=\"kupferkino/kupferkino.css?v={_stand}\">"
            + "<script defer src=\"kupferkino/einstellungen.js\"></script>"
            + $"<script defer src=\"kupferkino/kupferkino.js?v={_stand}\"></script>";
        return html.Insert(ende, zusatz);
    }
}
