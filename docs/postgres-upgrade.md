# Upgrading Postgres

Clarity pins Postgres to one major version (`postgres:18` in
`docker-compose.yml`). A newer major version cannot read the data directory
of the old one: on a volume with data of version 18, the `postgres:19` image
stops at start with

    Error: in 18+, these Docker images are configured to store database data
           in a format which is compatible with "pg_ctlcluster" [...]
           Counter to that, there appears to be PostgreSQL data in:
             /var/lib/postgresql/18/docker

It leaves the data untouched. Changing the image tag alone is therefore never
enough; Dependabot is told to skip major versions of Postgres for that reason.

## If the container no longer starts after an update

For a few days in December 2026 the compose file asked for `postgres:19`.
Whoever pulled then and now sees the error above loses nothing:
`git pull && docker compose up -d --build` brings version 18 back, and it
starts on the old data as before.

Only an installation that was first started in those days has its data in
version 19. It keeps `image: postgres:19` in its `docker-compose.yml`.

## Moving to a newer major version

The data moves by dump and restore into a new, empty volume. With 19 as the
example:

1. While still on the old version, dump everything:
   `docker compose exec -T postgres pg_dumpall -U clarity > clarity-all.sql`
2. `docker compose down`
3. In `docker-compose.yml`, set `image: postgres:19` and point the database
   at a new volume: `postgres19:/var/lib/postgresql` in the service, and
   `postgres19:` under `volumes:` at the end of the file. The same volume
   does not work, because the old directory in it stops the new image.
4. `docker compose up -d postgres`
5. `docker compose exec -T postgres psql -U clarity -d postgres < clarity-all.sql`
   The two errors that the role and the database `clarity` already exist are
   expected.
6. `docker compose up -d`, log in and check that everything is there. Only
   then delete the dump and the old volume: `docker volume rm clarity_postgres`

The dump contains every transaction and invoice. Keep it as safe as a backup
and delete it afterwards.