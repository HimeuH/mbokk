# Deploying `api/`

The API runs at `https://api.mbokk.samafacture.com` on an OVH VPS shared with
other applications (moved from the DigitalOcean droplet on 2026-10-14). This
covers `api/` only: `web/` is hosted on Vercel, configured there rather than in
this repo. Its `NEXT_PUBLIC_API_URL` must point at the API above, and is read at
build time, so changing it needs a new Vercel deployment.

## How a deploy works

A push to `main` touching `api/**` (or `deploy-api.yml` itself) runs
`.github/workflows/deploy-api.yml`; it can also be started by hand from the
Actions tab.

1. **CI**: Pint and `php artisan test` (`ci-api.yml`).
2. **Build**: `api/Dockerfile` is pushed to `ghcr.io/himeuh/mbokk-api:sha-<full commit SHA>`. `latest` is never used.
3. **Deploy**: the workflow sends one string over SSH, `deploy sha-<40 hex>`. On the server, `/opt/mbokk/deploy.sh`:
   - pulls the image and takes `docker-compose.prod.yml`, `docker/` and the encrypted config out of it (nothing is copied over SSH);
   - decrypts the config with the server's own key and checks that `APP_KEY`, `DB_PASSWORD` and `DOMAIN` are present;
   - runs migrations on the new image, aborting before any restart if they fail;
   - restarts `app` and `web`, then probes `web`'s `/health` for about 2 minutes;
   - restores the previous image if the probe fails.

**A rollback restores code, never schema.** Migrations are not reverted, so
keep them compatible with the previous release.

`/health` goes through nginx to PHP-FPM, so a deploy fails if nginx cannot
reach the app. It does not prove that Laravel or the database works, so run the
smoke test below after a risky change.

nginx must reach the app as `mbokk-app`, never `app`: `mbokk-web` is also on the
shared `edge` network, where another project's `app` can answer to that name.
That took the API down with 502s (found 2026-12-23).

## What runs on the server

Defined in `api/docker-compose.prod.yml`, installed under `/opt/mbokk`:

| Service | Container | Memory cap | Role |
|---|---|---|---|
| `web` | `mbokk-web` | 64 MB | This app's own nginx (`api/docker/nginx/app.conf`), plain HTTP on port 80 |
| `app` | `mbokk-app` | 320 MB | PHP-FPM |
| `pgsql` | `mbokk-pgsql` | 256 MB | Postgres 16, this app only |

No container publishes a host port. The shared edge proxy (`/opt/edge`, not in
this repo) terminates TLS and forwards HTTP to `mbokk-web:80` over the external
Docker network `edge`.

Persistent volumes: `mbokk_storage_public` (uploaded photos) and `pgsql_data`
(database). `mbokk_public` is refilled from the image at every boot.

`infra/proxy/mbokk.conf` is the **old** droplet's proxy vhost. It is not used
by this setup; do not install it.

## Secrets

**GitHub Actions** holds only what it needs to reach the server:

- `SERVER_HOST`: the VPS IPv4 address
- `SERVER_SSH_KEY`: private half of the deploy key

`GITHUB_TOKEN` covers the registry push. The old `SERVER_USER`, `SERVER_PORT`
and `APP_DIR` secrets are no longer read.

**App config** lives in `api/deploy/prod.env`, encrypted with SOPS/age and
committed: `APP_KEY`, `DOMAIN`, `FRONTEND_URL`, `DB_DATABASE`, `DB_USERNAME`,
`DB_PASSWORD`. The private key exists only at `/opt/mbokk/secrets/age.key` on
the server; `.sops.yaml` holds the public half.

Do not edit `/opt/mbokk/.env` by hand: every deploy overwrites it.

### Changing a config value

Editing an encrypted file needs the private key, so do it on the server with a
copy of `api/deploy/prod.env`:

```bash
SOPS_AGE_KEY_FILE=/opt/mbokk/secrets/age.key \
  sops --input-type dotenv --output-type dotenv prod.env
```

Copy the re-encrypted file back to `api/deploy/prod.env`, commit it and merge
to `main`. Never commit a decrypted copy. `FRONTEND_URL` drives both CORS and
the invite links, so it must match the real web origin.

## The deploy key is deliberately restricted

In root's `authorized_keys`, the key is pinned to the deploy script:

```
command="/opt/mbokk/deploy.sh",no-pty,no-agent-forwarding,no-port-forwarding,no-X11-forwarding ssh-ed25519 AAAA... github-actions
```

It cannot open a shell or copy files. `infra/deploy.sh` is that security
boundary, so **the pipeline does not install it**: after changing it, an admin
must copy it to `/opt/mbokk/deploy.sh` by hand. Do not loosen its request regex.

## Setting up a new server

Needs Docker with Compose, `sops`, and the edge proxy with its `edge` network.

1. Point the DNS for the API domain at the server.
2. Install `infra/deploy.sh` as `/opt/mbokk/deploy.sh` and make it executable.
3. Put the age private key at `/opt/mbokk/secrets/age.key`, readable by root only. With a new key, update `.sops.yaml` and re-encrypt `prod.env`.
4. Optional: write `prod` or `staging` to `/opt/mbokk/ENVIRONMENT` (default `prod`). It selects `api/deploy/<environment>.env`; only `prod.env` exists today.
5. If the GHCR package is private, log in with `DOCKER_CONFIG=/opt/mbokk/.docker docker login ghcr.io`. Each app on the host keeps its own credentials.
6. Pin the deploy key as shown above and set the two GitHub secrets.
7. Configure the edge proxy to forward the domain to `mbokk-web:80`.
8. Run the deploy workflow. It starts Postgres before migrating.

To load the Mbacké data once, after the first deploy:

```bash
cd /opt/mbokk
docker compose -f docker-compose.prod.yml exec app php artisan db:seed --class=FamilyTreeSeeder --force
```

To load the Syll family (safe to re-run, it does nothing if the tree already has
people), pass the phone number of the account that should own the tree. Without
it the tree belongs to a placeholder account nobody can log in to:

```bash
docker compose -f docker-compose.prod.yml exec -e SEED_OWNER_PHONE=+221XXXXXXXXX app \
  php artisan db:seed --class=SyllFamilySeeder --force
```

## Operations

Smoke test (expect `200` and `"success":true`):

```bash
curl -i "https://api.mbokk.samafacture.com/api/search?q=ab"
```

Logs, on the server:

```bash
cd /opt/mbokk && docker compose -f docker-compose.prod.yml logs --tail=100 app web
```

Manual rollback, on the server as admin (same script, older commit):

```bash
/opt/mbokk/deploy.sh "deploy sha-<full 40-character commit SHA>"
```

There is no database or photo backup configured in this repo.

The PHP base image is pinned to an exact patch release in `api/Dockerfile`
(8.5.12, for CVE-2026-109618 and CVE-2026-109619). Security updates therefore
need an explicit version bump there.
