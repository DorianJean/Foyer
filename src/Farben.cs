using System;
using System.Text.RegularExpressions;

namespace Foyer;

/// <summary>Erzeugt aus den Einstellungen die CSS-Variablen für Farben und Logo.</summary>
internal static partial class Farben
{
    private const string StandardLogo = """
url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 256 256%22 width=%22256%22 height=%22256%22%3E%3Cdefs%3E%3ClinearGradient id=%22cu%22 x1=%220%22 y1=%220%22 x2=%221%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23f3b886%22/%3E%3Cstop offset=%220.5%22 stop-color=%22%23c87533%22/%3E%3Cstop offset=%221%22 stop-color=%22%238a4a1f%22/%3E%3C/linearGradient%3E%3ClinearGradient id=%22gloss%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23ffffff%22 stop-opacity=%220.28%22/%3E%3Cstop offset=%221%22 stop-color=%22%23ffffff%22 stop-opacity=%220%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x=%2216%22 y=%2216%22 width=%22224%22 height=%22224%22 rx=%2252%22 fill=%22url(%23cu)%22/%3E%3Crect x=%2216%22 y=%2216%22 width=%22224%22 height=%22112%22 rx=%2252%22 fill=%22url(%23gloss)%22/%3E%3Cg fill=%22%230d1433%22 opacity=%220.92%22%3E%3Crect x=%2232%22 y=%2233%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%2232%22 y=%2275%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%2232%22 y=%22117%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%2232%22 y=%22159%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%2232%22 y=%22201%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%22210%22 y=%2233%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%22210%22 y=%2275%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%22210%22 y=%22117%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%22210%22 y=%22159%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3Crect x=%22210%22 y=%22201%22 width=%2214%22 height=%2222%22 rx=%224%22/%3E%3C/g%3E%3Cpath d=%22M104 86 L104 170 L176 128 Z%22 fill=%22%23040714%22 stroke=%22%23040714%22 stroke-width=%2214%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E")
""";

    public static string Css(PluginConfiguration werte)
    {
        var (akzent, hell, grund) = werte.Farbschema switch
        {
            "ozean" => ("#1fa2c9", "#9fe3f5", "#03111a"),
            "smaragd" => ("#2fa36b", "#a9ebc6", "#04120c"),
            "violett" => ("#8b5cf6", "#d3c0ff", "#0b0618"),
            "rubin" => ("#d12f45", "#ffb3bd", "#120408"),
            "eigene" => (Farbe(werte.Akzent, "#c87533"), Farbe(werte.AkzentHell, "#f3b886"), Farbe(werte.Hintergrund, "#040714")),
            _ => ("#c87533", "#f3b886", "#040714")
        };

        // Kupfer behält sein Nachtblau, sonst entstehen die Flächen aus Hintergrund und Akzent
        var kupfer = werte.Farbschema is not ("ozean" or "smaragd" or "violett" or "rubin" or "eigene");
        var mitte = kupfer ? "#0d1433" : $"color-mix(in srgb, {grund} 78%, {akzent})";
        var flaeche = kupfer ? "#131a3a" : $"color-mix(in srgb, {grund} 68%, {akzent})";
        var logo = LogoMuster().IsMatch(werte.Logo ?? string.Empty) ? $"url(\"{werte.Logo}\")" : StandardLogo.Trim();

        return $$"""
            :root {
              --bg-deep: {{grund}};
              --bg-mid: {{mitte}};
              --surface: {{flaeche}};
              --copper: {{akzent}};
              --copper-light: {{hell}};
              --copper-glow: color-mix(in srgb, {{akzent}} 38%, transparent);
              --netflix-red: #e50914;
              --text: #f3f5fb;
              --text-dim: #aab2cf;
              --ease: cubic-bezier(0.22, 0.8, 0.24, 1);
              --kk-marke: "";
              --kk-logo: {{logo}};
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
