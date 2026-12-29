using System;
using MediaBrowser.Model.Plugins;

namespace KupferKino;

/// <summary>Einstellungen. Die Namen entsprechen denen in kupferkino.js (dort klein geschrieben).</summary>
public class PluginConfiguration : BasePluginConfiguration
{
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

    // Arrays statt Listen: beim Einlesen ersetzen sie die Vorgabe, statt sie zu verdoppeln
    public Welt[] Welten { get; set; } =
    [
        new() { Name = "Harry Potter", Suche = ["Harry Potter", "Phantastische Tierwesen"], Farbe = "#d9a441" },
        new() { Name = "Ninjago", Suche = ["Ninjago"], Farbe = "#4fc35a" }
    ];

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
