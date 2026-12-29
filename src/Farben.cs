using System;
using System.Text.RegularExpressions;

namespace Foyer;

/// <summary>Erzeugt aus den Einstellungen die CSS-Variablen für Farben und Logo.</summary>
internal static partial class Farben
{
    // Foyer-Zeichen: ein erleuchteter Eingang. Es nimmt die Farben des Schemas an.
    private const string StandardLogo =
        "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' width='256' height='256'%3E%3Crect x='16' y='16' width='224' height='224' rx='52' fill='{grund}'/%3E%3Crect x='19' y='19' width='218' height='218' rx='49' fill='none' stroke='{akzent}' stroke-width='6'/%3E%3Cpath d='M88 178 L168 178 L212 234 Q205 237 188 237 L68 237 Q51 237 44 234 Z' fill='{akzent}' opacity='.45'/%3E%3Cpath d='M76 178 V104 A52 52 0 0 1 180 104 V178 Z' fill='{akzent}'/%3E%3Cpath d='M90 178 V104 A38 38 0 0 1 166 104 V178 Z' fill='{hell}'/%3E%3Cpath d='M116 102 L116 150 L156 126 Z' fill='{grund}' stroke='{grund}' stroke-width='8' stroke-linejoin='round'/%3E%3C/svg%3E";

    public static string Css(PluginConfiguration werte)
    {
        var (akzent, hell, grund) = werte.Farbschema switch
        {
            "kupfer" => ("#c87533", "#f3b886", "#040714"),
            "ozean" => ("#1fa2c9", "#9fe3f5", "#03111a"),
            "smaragd" => ("#2fa36b", "#a9ebc6", "#04120c"),
            "violett" => ("#8b5cf6", "#d3c0ff", "#0b0618"),
            "rubin" => ("#d12f45", "#ffb3bd", "#120408"),
            "eigene" => (Farbe(werte.Akzent, "#d9a441"), Farbe(werte.AkzentHell, "#f6e0b0"), Farbe(werte.Hintergrund, "#0b0a10")),
            _ => ("#d9a441", "#f6e0b0", "#0b0a10")
        };

        // Kupfer behält sein Nachtblau, sonst entstehen die Flächen aus Hintergrund und Akzent
        var kupfer = werte.Farbschema == "kupfer";
        var mitte = kupfer ? "#0d1433" : $"color-mix(in srgb, {grund} 84%, {akzent})";
        var flaeche = kupfer ? "#131a3a" : $"color-mix(in srgb, {grund} 76%, {akzent})";
        var logo = LogoMuster().IsMatch(werte.Logo ?? string.Empty) ? $"url(\"{werte.Logo}\")" : "url(\"data:image/svg+xml," + StandardLogo
                .Replace("{akzent}", akzent, StringComparison.Ordinal)
                .Replace("{hell}", hell, StringComparison.Ordinal)
                .Replace("{grund}", grund, StringComparison.Ordinal)
                .Replace("#", "%23", StringComparison.Ordinal) + "\")";

        return $$"""
            :root {
              --grund: {{grund}};
              --grund-mitte: {{mitte}};
              --flaeche: {{flaeche}};
              --akzent: {{akzent}};
              --akzent-hell: {{hell}};
              --akzent-glut: color-mix(in srgb, {{akzent}} 38%, transparent);
              --fortschritt: #e50914;
              --text: #f3f5fb;
              --text-dim: #aab2cf;
              --ease: cubic-bezier(0.22, 0.8, 0.24, 1);
              --fy-marke: "";
              --fy-logo: {{logo}};
            }
            """;
    }

    // Nur echte Farbwerte ins CSS lassen
    private static string Farbe(string? wert, string ersatz) => FarbMuster().IsMatch(wert ?? string.Empty) ? wert! : ersatz;

    [GeneratedRegex("^#[0-9a-fA-F]{6}\\z")]
    private static partial Regex FarbMuster();

    [GeneratedRegex("^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,700000}\\z")]
    private static partial Regex LogoMuster();
}
