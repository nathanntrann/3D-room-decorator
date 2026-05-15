# 0004. No backend; share via URL hash

Date: 2026-05-12
Status: Accepted

## Context

Users want to share a design. Real-time collaboration was explicitly deferred for v1.
A backend would add hosting, auth, and a tiny operational burden disproportionate to
the v1 brief.

## Decision

Encode the entire design as base64url JSON in the URL **fragment** (`#d=...`). The
fragment never reaches a server. On load, the store reads the hash before localStorage.
After load, we clear the hash so subsequent saves don't carry a stale payload.

## Alternatives considered

- **Cloudflare Workers + KV** — Reasonable next step, but requires DNS, secrets, and
  cost monitoring. Defer.
- **Supabase / Firebase** — Pulls in auth and quota concerns we don't need yet.
- **GitHub Gists** — Cute, but requires user auth.

## Consequences

- Sharing works fully offline / behind firewalls.
- URL length is a soft cap (~2 KB safe across browsers, ~32 KB max). When this bites,
  options are:
  1. Add `lz-string` compression in `persistence/io.ts` (small, dep-light).
  2. Move to a tiny backend (new ADR required).
- The shared link reveals the entire design payload — fine, since there's nothing
  private about furniture placement.
