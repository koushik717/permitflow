FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy solution and project files first for layer caching
COPY PermitFlow.sln .
COPY PermitFlow.Api/PermitFlow.Api.csproj PermitFlow.Api/
COPY PermitFlow.Tests/PermitFlow.Tests.csproj PermitFlow.Tests/

# Restore dependencies
RUN dotnet restore

# Copy source code
COPY . .

# Build and publish the API project
RUN dotnet publish PermitFlow.Api/PermitFlow.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# ── Runtime stage ────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

# Install curl for health checks
RUN apt-get update && apt-get install -y curl --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Copy published output
COPY --from=build /app/publish .

# Create non-root user
RUN adduser --disabled-password --gecos "" appuser \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "PermitFlow.Api.dll"]
