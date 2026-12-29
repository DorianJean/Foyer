using System;
using System.Collections.Generic;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace KupferKino;

/// <summary>Das Plugin selbst: Name, Kennung und Einstellungsseite.</summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
    }

    public static Plugin? Instance { get; private set; }

    public override string Name => "KupferKino";

    public override string Description => "Banner, Welten, Vorschläge, Quiz und Design für KupferKino.";

    public override Guid Id => Guid.Parse("6f3c1c52-7d0b-4f0e-9a43-2b8e5f6c7a10");

    public IEnumerable<PluginPageInfo> GetPages()
    {
        yield return new PluginPageInfo
        {
            Name = "KupferKino",
            DisplayName = "KupferKino",
            EmbeddedResourcePath = "KupferKino.einstellungen.html",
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
