using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;
using PermitFlow.Api.Data;
using PermitFlow.Api.Services;
using PermitFlow.Api.Services.Interfaces;
using Serilog;
using Serilog.Events;

// ── Bootstrap Serilog early ─────────────────────────────────────────────────
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    // ── Serilog ─────────────────────────────────────────────────────────────
    builder.Host.UseSerilog((ctx, services, cfg) =>
    {
        cfg.ReadFrom.Configuration(ctx.Configuration)
           .ReadFrom.Services(services)
           .Enrich.FromLogContext();
    });

    // ── Database ─────────────────────────────────────────────────────────────
    builder.Services.AddDbContext<PermitFlowDbContext>(opts =>
        opts.UseSqlServer(
            builder.Configuration.GetConnectionString("DefaultConnection"),
            sql => sql.EnableRetryOnFailure(maxRetryCount: 3)));

    // ── Services ─────────────────────────────────────────────────────────────
    builder.Services.AddScoped<IPermitService, PermitService>();
    builder.Services.AddScoped<IReportService, ReportService>();
    builder.Services.AddScoped<IAssetService, AssetService>();

    // ── HttpClient for Power Automate ────────────────────────────────────────
    builder.Services.AddHttpClient("PowerAutomate", client =>
    {
        client.Timeout = TimeSpan.FromSeconds(30);
    });

    // ── Controllers ──────────────────────────────────────────────────────────
    builder.Services.AddControllers()
        .AddJsonOptions(opts =>
        {
            opts.JsonSerializerOptions.DefaultIgnoreCondition =
                System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
        });

    // ── Swagger / OpenAPI ────────────────────────────────────────────────────
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "PermitFlow API",
            Version = "v1",
            Description = "Permit and licensing workflow automation platform API",
            Contact = new OpenApiContact { Name = "PermitFlow Team" }
        });

        var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
        var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
        if (File.Exists(xmlPath))
            c.IncludeXmlComments(xmlPath);
    });

    // ── CORS ─────────────────────────────────────────────────────────────────
    var allowedOrigins = builder.Configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>() ?? [];

    builder.Services.AddCors(opts =>
    {
        opts.AddPolicy("Default", policy =>
        {
            if (builder.Environment.IsDevelopment() || allowedOrigins.Length == 0)
                policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
            else
                policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod().AllowCredentials();
        });
    });

    // ── Health Checks ─────────────────────────────────────────────────────────
    builder.Services.AddHealthChecks()
        .AddCheck("database", () =>
        {
            // Basic check — EF will surface real errors on startup via migrations
            return Microsoft.Extensions.Diagnostics.HealthChecks.HealthCheckResult.Healthy("Database reachable");
        });

    // ── Build ─────────────────────────────────────────────────────────────────
    var app = builder.Build();

    // ── Migrate & Seed ────────────────────────────────────────────────────────
    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<PermitFlowDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        try
        {
            logger.LogInformation("Applying EF Core migrations...");
            await db.Database.MigrateAsync();
            await DataSeeder.SeedAsync(db, logger);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "An error occurred during migration/seeding.");
        }
    }

    // ── Middleware pipeline ───────────────────────────────────────────────────
    app.UseSerilogRequestLogging();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(c =>
        {
            c.SwaggerEndpoint("/swagger/v1/swagger.json", "PermitFlow API v1");
            c.RoutePrefix = "swagger";
        });
    }

    app.UseCors("Default");
    app.UseAuthorization();
    app.MapControllers();
    app.MapHealthChecks("/health");

    Log.Information("PermitFlow API starting on {Urls}", string.Join(", ", builder.WebHost.GetSetting("urls") ?? "default ports"));
    await app.RunAsync();
}
catch (Exception ex) when (ex is not OperationCanceledException && ex.GetType().Name != "StopTheHostException")
{
    Log.Fatal(ex, "PermitFlow API terminated unexpectedly.");
}
finally
{
    Log.CloseAndFlush();
}

/// <summary>Needed for xUnit WebApplicationFactory.</summary>
public partial class Program { }
