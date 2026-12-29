using System;
using MediaBrowser.Model.Plugins;

namespace Foyer;

/// <summary>Einstellungen. Die Namen entsprechen denen in foyer.js (dort klein geschrieben).</summary>
public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>Name in Intro und Anmeldung. Leer: Name des Servers.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>auto, de oder en.</summary>
    public string Sprache { get; set; } = "auto";

    /// <summary>Eigenes Logo als data-Adresse. Leer: mitgeliefertes Logo.</summary>
    public string Logo { get; set; } = string.Empty;

    /// <summary>Das ganze Design. Aus: nur die Funktionen, Jellyfins Aussehen bleibt.</summary>
    public bool Design { get; set; } = true;

    /// <summary>kupfer, ozean, smaragd, violett, rubin oder eigene.</summary>
    public string Farbschema { get; set; } = "kupfer";

    public string Akzent { get; set; } = "#c87533";

    public string AkzentHell { get; set; } = "#f3b886";

    public string Hintergrund { get; set; } = "#040714";

    public bool KopfLinks { get; set; }

    public bool Schnee { get; set; } = true;

    public int Anzahl { get; set; } = 6;

    public int Weiterschauen { get; set; } = 2;

    public int Sekunden { get; set; } = 9;

    public bool LoginHintergrund { get; set; } = true;

    public bool Intro { get; set; } = true;

    public bool IntroTon { get; set; } = true;

    public bool Quiz { get; set; } = true;

    public int QuizRunden { get; set; } = 10;

    public int QuizSekunden { get; set; } = 15;

    public bool Ueberraschung { get; set; } = true;

    public bool KuerzlichHinzugefuegt { get; set; }

    public int NeuTage { get; set; } = 7;

    public bool Abzeichen4k { get; set; } = true;

    public Vorschlaege Vorschlaege { get; set; } = new();

    public int GenreReihen { get; set; } = 5;

    public string[] Genres { get; set; } = Array.Empty<string>();

    public bool Sammlungen { get; set; } = true;

    public Welt[] Welten { get; set; } = Array.Empty<Welt>();

    public string Jahreszeit { get; set; } = "auto";
}

public class Vorschlaege
{
    public bool WeilGesehen { get; set; } = true;

    public bool Ungesehen { get; set; } = true;

    public bool Serien { get; set; } = true;

    public bool TopBewertet { get; set; } = true;

    public bool Familienvideos { get; set; } = true;

    public bool Kurz { get; set; } = true;

    public bool Musik { get; set; } = true;

    public bool Jahrzehnt { get; set; } = true;

    public bool Nochmal { get; set; } = true;
}

public class Welt
{
    public string Name { get; set; } = string.Empty;

    public string[] Suche { get; set; } = Array.Empty<string>();

    public string Farbe { get; set; } = string.Empty;
}
