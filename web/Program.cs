using System.Text.Json;
using System.Text.Json.Serialization;
using HitRefresh.WebLedger.Data;
using HitRefresh.WebLedger.Services;
using HitRefresh.WebLedger.Web.Services;
using HitRefresh.WebLedger.Web.Services.HealthChecks;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Steeltoe.Extensions.Configuration.Placeholder;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddPlaceholderResolver();

var mysql = builder.Configuration["ConnectionStrings:mysql"];

builder.Services
    .AddEndpointsApiExplorer()
    .AddSwaggerGen();

// ========== CORS configuration (issue #23) ==========
// Origins and methods are configurable through environment variables so that
// deployments can override them without changing code. Defaults keep the
// original development behaviour (local Vite dev server, any method).
var allowedOrigins = builder.Configuration["WL_CORS_ORIGINS"] ?? "http://localhost:5173";
var allowedMethods = builder.Configuration["WL_CORS_METHODS"] ?? "*";

var origins = allowedOrigins.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
var methods = allowedMethods.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        if (origins.Length == 1 && origins[0] == "*")
            policy.AllowAnyOrigin();
        else
            policy.WithOrigins(origins);

        if (methods.Length == 1 && methods[0] == "*")
            policy.AllowAnyMethod();
        else
            policy.WithMethods(methods);

        policy.AllowAnyHeader();

        // AllowCredentials cannot be combined with AllowAnyOrigin.
        if (!(origins.Length == 1 && origins[0] == "*"))
            policy.AllowCredentials();
    });
});

// ========== Services ==========
builder.Services.AddControllers();
builder.Services.AddScoped<IConfigManager, DirectConfigManager>();
builder.Services.AddScoped<ILedgerManager, DirectLedgerManager>();
builder.Services.AddLogging();
builder.Services.AddSingleton<AccessMiddleware>();
builder.Services.AddHttpClient();
builder.Services.AddScoped<ServiceAvailabilityHealthCheck>();

builder.Services.AddDbContext<LedgerContext>(
    c => c.UseMySql(
        mysql,
        ServerVersion.AutoDetect(mysql),
        b => b.MigrationsAssembly("WebLedger")));

builder.Services.AddRazorPages();

// ========== Health checks (issue #38) ==========
builder.Services.AddHealthChecks()
    .AddDbContextCheck<LedgerContext>(
        name: "mysql-database",
        failureStatus: HealthStatus.Unhealthy,
        tags: new[] { "database", "ready", "critical" })
    .AddCheck<ServiceAvailabilityHealthCheck>(
        "external_service",
        failureStatus: HealthStatus.Unhealthy,
        tags: new[] { "external", "ready" })
    .AddCheck("self", () => HealthCheckResult.Healthy("Application is running"));

var app = builder.Build();

// ========== HTTP request pipeline ==========
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseMiddleware<ErrorHandlingMiddleware>();
}
else
{
    app.UseHsts();
}

app.UseStaticFiles();
app.UseRouting();

// Enable CORS after routing and before authorization/middleware.
app.UseCors("AllowFrontend");

app.UseAuthorization();
app.UseMiddleware<AccessMiddleware>();
app.MapRazorPages();
app.MapControllers();

// ========== Health check endpoints ==========
static async Task WriteBasicHealthResponse(HttpContext context, HealthReport report)
{
    context.Response.ContentType = "application/json";
    var response = new
    {
        status = report.Status.ToString(),
        totalDuration = $"{report.TotalDuration.TotalMilliseconds}ms",
        checks = report.Entries.Count,
        healthy = report.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
        degraded = report.Entries.Count(e => e.Value.Status == HealthStatus.Degraded),
        unhealthy = report.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy)
    };
    await context.Response.WriteAsJsonAsync(response);
}

static async Task WriteDetailedHealthResponse(HttpContext context, HealthReport report)
{
    context.Response.ContentType = "application/json";
    var options = new JsonSerializerOptions
    {
        WriteIndented = context.Request.Query.ContainsKey("pretty"),
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };
    var response = new
    {
        status = report.Status.ToString(),
        totalDuration = $"{report.TotalDuration.TotalMilliseconds}ms",
        checks = report.Entries.Select(e => new
        {
            name = e.Key,
            status = e.Value.Status.ToString(),
            description = e.Value.Description,
            details = e.Value.Data
        })
    };
    await context.Response.WriteAsJsonAsync(response, options);
}

app.MapHealthChecks("/health", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready"),
    ResponseWriter = WriteBasicHealthResponse
});

app.MapHealthChecks("/health/detailed", new HealthCheckOptions
{
    Predicate = _ => true,
    ResponseWriter = WriteDetailedHealthResponse
});

app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("critical"),
    ResponseWriter = WriteBasicHealthResponse
});

app.Run();
