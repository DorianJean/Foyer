using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace Foyer;

/// <summary>Das Plugin selbst: Name, Kennung und Einstellungsseite.</summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
        UebernimmAlteEinstellungen(applicationPaths);
    }

    public static Plugin? Instance { get; private set; }

    public override string Name => "Foyer";

    public override string Description => "A cinema-style home screen for Jellyfin: banner, worlds, suggestions, movie quiz and themes.";

    public override Guid Id => Guid.Parse("6f3c1c52-7d0b-4f0e-9a43-2b8e5f6c7a10");

    // Frühere Fassungen speicherten unter anderem Namen und kannten nur ein Farbschema.
    // Beides wird einmalig übernommen, damit ein Server nach dem Aktualisieren aussieht wie vorher.
    private void UebernimmAlteEinstellungen(IApplicationPaths pfade)
    {
        try
        {
            var quelle = ConfigurationFilePath;
            if (!File.Exists(quelle))
            {
                quelle = Directory.Exists(pfade.PluginConfigurationsPath)
                    ? Directory.EnumerateFiles(pfade.PluginConfigurationsPath, "*.xml").FirstOrDefault(IstFruehereFassung)
                    : null;
            }

            if (quelle is null)
            {
                return;
            }

            var inhalt = File.ReadAllText(quelle);
            if (!inhalt.Contains("<Farbschema>", StringComparison.Ordinal))
            {
                inhalt = inhalt.Replace("</PluginConfiguration>", "  <Farbschema>kupfer</Farbschema>\n</PluginConfiguration>", StringComparison.Ordinal);
            }
            else if (quelle == ConfigurationFilePath)
            {
                return;
            }

            File.WriteAllText(ConfigurationFilePath, inhalt);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Dann beginnt Foyer mit den Vorgaben
        }
    }

    private static bool IstFruehereFassung(string datei)
    {
        var inhalt = File.ReadAllText(datei);
        return inhalt.Contains("<LoginHintergrund>", StringComparison.Ordinal)
            && inhalt.Contains("<QuizSekunden>", StringComparison.Ordinal)
            && inhalt.Contains("<WeilGesehen>", StringComparison.Ordinal);
    }

    public IEnumerable<PluginPageInfo> GetPages()
    {
        yield return new PluginPageInfo
        {
            Name = "Foyer",
            DisplayName = "Foyer",
            EmbeddedResourcePath = "Foyer.einstellungen.html",
            EnableInMainMenu = true,
            MenuIcon = "movie"
        };
    }
}

/// <summary>Meldet den Einbau in die Weboberfläche bei Jellyfin an.</summary>
public class Dienste : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
        => serviceCollection.AddTransient<IStartupFilter, WebEinbau>();
}
