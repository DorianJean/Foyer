using System;
using System.Collections.Generic;
using System.IO;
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

    // Bis Version 1.2 hieß das Plugin KupferKino. Dessen Einstellungen gelten weiter.
    private void UebernimmAlteEinstellungen(IApplicationPaths pfade)
    {
        try
        {
            var alt = Path.Combine(pfade.PluginConfigurationsPath, "KupferKino.xml");
            if (File.Exists(alt) && !File.Exists(ConfigurationFilePath))
            {
                File.Copy(alt, ConfigurationFilePath);
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Dann beginnt Foyer mit den Vorgaben
        }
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
