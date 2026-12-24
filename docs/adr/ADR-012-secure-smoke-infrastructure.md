# ADR-012: Secure the smoke-test infrastructure

## Status

Accepted

## Context

The public Browserless and smoke-runner endpoints allowed unauthenticated access. Browserless exposes browser automation, while the smoke runner allowed anyone to start tests and read their output.

## Decision

Browserless uses its built-in `TOKEN` authentication with `STRICT_TOKEN_USE=true`. The smoke runner requires a separate bearer token for `POST /run`; triggers are disabled when no token is configured. Its public health endpoint returns only health and run-status metadata, never test output. Tokens are stored in Coolify secrets, not in the image or repository.

## Consequences

Scheduled and manual smoke tests continue with authenticated requests. Public health checks remain available, but browser automation, test triggering, metrics, and test output are no longer publicly accessible. Coolify's Browserless health check must use TCP because strict token mode also protects HTTP management endpoints.
