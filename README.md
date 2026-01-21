# Dokploy MCP Server

Complete Model Context Protocol (MCP) server for [Dokploy](https://dokploy.com) - the open source alternative to Netlify, Vercel, and Heroku.

Built with **Effect** for type-safe, composable error handling and service layers.

## Features

**140 tools** across 13 categories:

- **Projects** (6 tools): Create, update, duplicate, remove projects
- **Applications** (26 tools): Deploy, manage Git providers, configure builds, monitoring
- **PostgreSQL** (13 tools): Full database lifecycle management
- **MySQL** (13 tools): Full database lifecycle management
- **MariaDB** (13 tools): Full database lifecycle management
- **MongoDB** (13 tools): Full database lifecycle management
- **Redis** (13 tools): Full cache/database lifecycle management
- **Domains** (9 tools): DNS management, SSL certificates, Traefik.me
- **Docker Compose** (20 tools): Compose services, Git integration
- **Deployments** (3 tools): Deployment history and logs
- **Environments** (5 tools): Environment management
- **Certificates** (5 tools): SSL/TLS certificate management
- **Admin/Servers** (12 tools): Server management, Docker cleanup
- **Backups** (10 tools): Backup configuration, S3/R2 destinations
- **Registries** (6 tools): Docker registry management
- **SSH Keys** (6 tools): SSH key management
- **Notifications** (9 tools): Slack, Discord, Telegram, Email
- **Git Providers** (15 tools): GitHub, GitLab, Bitbucket, Gitea

## Requirements

- [Bun](https://bun.sh) v1.0+ (or Node.js v18+)
- Dokploy server instance
- API key from Dokploy dashboard

## Installation

```bash
bun install
```

## Configuration

Set the following environment variables:

```bash
export DOKPLOY_URL="https://your-dokploy-server.com/api"
export DOKPLOY_API_KEY="your-api-key"
```

Get your API key from: Dokploy Dashboard > Settings > Profile > API/CLI Section

## Usage

### Run directly

```bash
bun run src/index.ts
```

### Configure with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "dokploy": {
      "command": "bun",
      "args": ["run", "/path/to/dokploy-mcp/src/index.ts"],
      "env": {
        "DOKPLOY_URL": "https://your-dokploy-server.com/api",
        "DOKPLOY_API_KEY": "your-api-key"
      }
    }
  }
}
```

### Configure with Cursor/Windsurf

Add to your MCP settings:

```json
{
  "mcpServers": {
    "dokploy": {
      "command": "bun",
      "args": ["run", "/path/to/dokploy-mcp/src/index.ts"],
      "env": {
        "DOKPLOY_URL": "https://your-dokploy-server.com/api",
        "DOKPLOY_API_KEY": "your-api-key"
      }
    }
  }
}
```

## Available Tools

### Project Management
- `project-all` - List all projects
- `project-one` - Get project details
- `project-create` - Create a new project
- `project-update` - Update project
- `project-duplicate` - Duplicate project
- `project-remove` - Delete project

### Application Management
- `application-one` - Get application details
- `application-create` - Create application
- `application-update` - Update configuration
- `application-delete` - Delete application
- `application-deploy` - Deploy application
- `application-redeploy` - Redeploy application
- `application-start` - Start application
- `application-stop` - Stop application
- `application-reload` - Reload application
- `application-move` - Move to different environment
- `application-cancel-deployment` - Cancel deployment
- `application-save-build-type` - Configure build type
- `application-save-environment` - Save environment variables
- `application-save-github-provider` - Configure GitHub
- `application-save-gitlab-provider` - Configure GitLab
- `application-save-bitbucket-provider` - Configure Bitbucket
- `application-save-gitea-provider` - Configure Gitea
- `application-save-git-provider` - Configure custom Git
- `application-save-docker-provider` - Configure Docker
- `application-disconnect-git-provider` - Disconnect Git
- `application-read-monitoring` - Get monitoring data
- `application-read-traefik-config` - Get Traefik config
- `application-update-traefik-config` - Update Traefik config
- `application-refresh-token` - Refresh auth token
- `application-clean-queues` - Clear queues
- `application-kill-build` - Kill build process

### Database Management (PostgreSQL, MySQL, MariaDB, MongoDB, Redis)
Each database type supports:
- `{db}-create` - Create database
- `{db}-one` - Get details
- `{db}-update` - Update config
- `{db}-remove` - Delete database
- `{db}-deploy` - Deploy
- `{db}-start` - Start
- `{db}-stop` - Stop
- `{db}-reload` - Reload
- `{db}-rebuild` - Rebuild
- `{db}-change-status` - Change status
- `{db}-save-external-port` - Configure port
- `{db}-save-environment` - Save env vars
- `{db}-move` - Move to environment

### Domain Management
- `domain-by-application-id` - List app domains
- `domain-by-compose-id` - List compose domains
- `domain-one` - Get domain details
- `domain-create` - Create domain
- `domain-update` - Update domain
- `domain-delete` - Delete domain
- `domain-validate` - Validate DNS
- `domain-generate` - Generate domain suggestion
- `domain-can-generate-traefik-me` - Check Traefik.me

### And many more...

See tool descriptions in Claude for full details.

## Architecture

This MCP server is built with Effect for:

- **Type-safe errors**: `ConfigError`, `ApiError`, `NetworkError` with tagged unions
- **Service layers**: `DokployConfigService` and `DokployClientService` for dependency injection
- **Composable effects**: All API calls return `Effect<T, DokployError, DokployClientService>`
- **Pure Effect**: Effect Schema for all validation, JSONSchema for MCP tool definitions

```typescript
// Example: Effect-based API call
export const listProjects = Effect.gen(function* () {
  const client = yield* DokployClientService;
  return yield* client.get("project.all");
});
```

## Development

```bash
# Run with hot reload
bun run dev

# Run tests
bun test
```

## License

MIT
