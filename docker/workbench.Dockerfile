# QA workbench: .NET 8 SDK + Playwright browsers (from the official image),
# plus Node (MCP agents) and Python (Word/Excel document generation).
FROM mcr.microsoft.com/playwright/dotnet:v1.49.0-noble
ENV DEBIAN_FRONTEND=noninteractive TZ=Asia/Karachi DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
RUN apt-get update \
 && apt-get install -y --no-install-recommends nodejs npm python3 python3-docx python3-openpyxl git tzdata \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /work
