# NEWS FLOW

NEWS FLOW helps municipal green space departments decide which street trees
need water. Soil moisture sensors measure the soil water tension at 30, 60 and
90 cm depth; the application compares these readings with target values for
each tree and shows the result on a map and in detailed charts.

This repository contains the open-source edition of NEWS FLOW, developed by
[Fraunhofer FIT](https://www.fit.fraunhofer.de/).

## Features

- **Overview** (`/overview`): live map and table of all trees with sensors,
  coloured by irrigation need.
- **Dashboard** (`/dashboard`): soil moisture history per tree, comparison
  with previous years, target values and tree notes.
- **Administration** (`/admin`): maintain trees and sensors individually or
  by CSV, manage irrigation areas and edit irrigation strategies by site or age.
- **Login** with email and password, password reset, and role-based access.

Not included in this edition: irrigation round planning and execution, sensor data ingestion
(MQTT), weather forecasts and user administration.

## Tech stack

[Next.js](https://nextjs.org/) 15 (App Router) · TypeScript ·
[Supabase](https://supabase.com/) (PostgreSQL, Auth, row level security) ·
[Tailwind CSS](https://tailwindcss.com/) 4 · [shadcn/ui](https://ui.shadcn.com/) ·
[Leaflet](https://leafletjs.com/) · [Recharts](https://recharts.org/) ·
[Biome](https://biomejs.dev/) · [Lefthook](https://lefthook.dev/)

## Prerequisites

- [Node.js](https://nodejs.org/) **24** (see `.nvmrc`) and npm
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), running.
  The local Supabase stack runs in Docker containers.

The Supabase CLI is installed with the project dependencies; there is nothing
to install globally.

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/FraunhoferFITBusinessInformationSystems/NEWS-FLOW.git
cd NEWS-FLOW
npm install
```

`npm install` also installs the Git hooks (see [Git hooks](#git-hooks)).

### 2. Start the local database

```bash
npx supabase start
```

The first start downloads the Docker images and takes a few minutes. It then
creates the database from the migrations in `supabase/migrations/`: tables,
views, row level security policies and the four application roles. It then
loads fictional demo data from `supabase/seed.sql` (see [Demo data](#demo-data)).

For an existing local database, run `npx supabase migration up --local` to
apply pending migrations without resetting data. The administration migration
requires unique active tree numbers within each site and unique area names
within each section. Resolve duplicates before upgrading.

If your local database was created before the demo data existed, load it with
`npx supabase db reset` (this deletes all other data).

At the end, the command prints the local URLs and keys. Show them again at any
time with `npx supabase status`.

### 3. Configure the environment

Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Value for local development |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | "API URL" from `npx supabase status`, usually `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | "anon key" or "Publishable key" from `npx supabase status` |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_MAINTENANCE_MODE` | optional, `false` |
| `NEXT_PUBLIC_SOURCE_CODE_URL` | optional, leave empty (see [License](#license)) |

**The first three variables are required. Without them the application does
not start.** Never put the service role key into `.env.local`; the application
does not use it.

### 4. Sign in

The demo data includes a login with the role `Sachbearbeiter:in`:

| Email | Password |
|---|---|
| `demo@example.com` | `Demo1234` |

To create a login of your own, follow the steps below. Logins are created by
an administrator; there is no self-registration.

1. Open Supabase Studio at `http://127.0.0.1:54323`.
2. Go to **Authentication → Users → Add user → Create new user**, enter an
   email and a password (at least 8 characters with upper and lower case
   letters and a digit) and tick **Auto Confirm User**.
3. In the **SQL Editor**, link the login to a role:

   ```sql
   insert into public.users (id, email, first_name, last_name, role_id)
   select u.id, u.email, 'Max', 'Mustermann', r.id
   from auth.users u, public.roles r
   where u.email = '<your email>' and r.role_name = 'Sachbearbeiter:in';
   ```

The roles are `Super-Administrator`, `Administrator`, `Sachbearbeiter:in` and
`Gärtner:in`. The first three may open the overview and the dashboard. A login
without a row in `public.users` is sent to `/no-role`.

Only `Administrator` and `Super-Administrator` see **Administration**. To
try it locally, create a separate login as above with `Administrator` in
place of `Sachbearbeiter:in`. The demo login does not have write access to
the registers.

### 5. Run the application

```bash
npm run dev
```

Open `http://localhost:3000` and sign in.

If file changes are not picked up (for example in containers, on network
drives or in some VM setups), use `npm run dev:polling` instead.

## Administration

- **Baumdatenpflege** (`/admin/trees`): edit trees, archive with a reason or
  restore. Before archiving, deactivate or unassign active sensors.
- **Sensorverwaltung** (`/admin/sensors`): edit soil moisture sensors, check
  reading dates and warnings, and assign sensors by site and tree number.
  Reassignment also changes where historical readings appear: the views
  join readings to the sensor's current tree.
- **Bewässerungsbereiche** (`/admin/areas`): create and edit areas, move
  trees individually or by site, and activate or deactivate sections.
  Inactive areas keep their trees but cannot receive new ones.
- **Bewässerungsstrategien** (`/admin/strategies`): set the maximum soil
  water tension at each depth and litres per irrigation. **Standalter** sets
  defaults by age. In **Objekt**, choose **Bearbeiten** for a site to apply
  one strategy to all its trees, including those without a planting year.
  Switching back to **Standalter** keeps the site values for later reuse.

### CSV import

Download the template in either register. Use UTF-8, a comma or semicolon
delimiter, all template columns and at most 5,000 records / 800 KiB per file.
Create the areas before importing trees, and the trees before assigning sensors.

- Trees match by `Objekt` + `Baum-Nr.`. Use UTM 32N for `Rechtswert` and
  `Hochwert`. `Bereich` and `Gebiet` identify the section and area name.
- Sensors match by `Sensor-ID`. Use `ja` or `nein` for `Aktiv`. Supply
  both `Objekt` and `Baum-Nr.` for a tree assignment. Empty sensor names
  and notes preserve existing values.

Check the preview before confirming. The import inserts new rows and updates
matches in one transaction. Missing records and blank assignments are left
alone. Use the editor to remove an assignment. Duplicate keys in the file,
unknown assignments and matches to archived trees without an active match
block the import. No sensor readings are imported.

## Demo data

`supabase/seed.sql` fills the local database with fictional data:

- a login `demo@example.com` / `Demo1234` with the role `Sachbearbeiter:in`
- four sites (Lindenallee, Am Stadtpark, Kastanienweg, Platanenring) with five
  trees each; trees 1 to 4 have a sensor, tree 5 has none and therefore does
  not appear on the overview or the dashboard
- two readings per day on the 30, 60 and 90 cm depths, from 1 January two
  years ago until the day of the reset, with seasonal drying cycles
- irrigation targets for site ages 1 to 10
- two notes on Lindenallee tree 2

The dates are relative to the day of the reset, so the latest readings are
always current. Run `npx supabase db reset` to bring them up to date again.

### Special cases

Some sensors deliberately carry incomplete or unusual data, so the filters and
UI states can be tested. Sensor ids follow the pattern `DEMO-<site>-<tree>`.

| Sensor | Site and tree | Data | Where to see it |
|---|---|---|---|
| `DEMO-LA-02` | Lindenallee 2 | 60 cm channel invalid (resistance above 1,000,000 Ω) from 1 to 20 July of every year and from 14 to 10 days ago | Dashboard: gaps in the chart and the gap hint |
| `DEMO-SP-01` | Am Stadtpark 1 | 30 cm channel invalid for the last 3 days | Overview: pin colour derived from 60 and 90 cm only |
| `DEMO-SP-03` | Am Stadtpark 3 | No readings for the last 5 days | Overview: grey pin (reading older than 2 days) |
| `DEMO-KW-02` | Kastanienweg 2 | About 5 % of the readings lack the 90 cm value (not in the last 7 days) | Dashboard: these readings are left out |
| `DEMO-KW-04` | Kastanienweg 4 | Sensor switched off (`is_active = false`) | Overview: missing on the live map, listed in the table |
| `DEMO-PR-04` | Platanenring 4 | Site age 15, no matching irrigation target | Overview: blue pin (no irrigation strategy) |

### Removing the demo data

To start with your own data, run `supabase/scripts/remove-demo-data.sql` in
the SQL editor of Supabase Studio. It deletes the demo rows only: they are
recognised by their ids (prefix `d0000000-0000-4000-` for the login,
irrigation areas and trees, `DEMO-` for sensors), so your own rows stay.
Irrigation targets are removed only while they still hold the demo values.

`npx supabase db reset` loads the demo data again. To stop that, set
`enabled = false` under `[db.seed]` in `supabase/config.toml`.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run dev:polling` | Same, with polling file watching |
| `npm run build` / `npm start` | Production build / serves the build |
| `npm run lint` | Checks formatting, lint rules and import order with Biome |
| `npm run format` | Formats all files with Biome |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run db:types` | Generates `lib/supabase/supabase.ts` from the local database |
| `npm run sbom` | Generates the SPDX software bill of materials `SPDX_news-flow.spdx.json` |
| `npx supabase status` | Shows the local URLs and keys |
| `npx supabase db reset` | Rebuilds the local database from the migrations and reloads the [demo data](#demo-data) (deletes all other data) |
| `npx supabase stop` | Stops the local Supabase stack |

Emails sent by the local stack (for example password reset links) are not
delivered to real mailboxes; they appear in the mail catcher at
`http://127.0.0.1:54324`. To send real emails, connect an SMTP server of your
own: locally with the `[auth.email.smtp]` settings in `supabase/config.toml`
(see the [CLI configuration reference](https://supabase.com/docs/guides/local-development/cli/config#auth.email.smtp.host)),
on a hosted project in the dashboard (see
[Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)).
Keep the SMTP password out of `config.toml`: reference it as
`env(SMTP_PASS)` and put the value into `supabase/.env`, which git ignores.

## Using a hosted Supabase project

`supabase/config.toml` only applies to the local stack. When you run NEWS FLOW
against a project on [supabase.com](https://supabase.com/), raise the row
limit there as well: in the Supabase dashboard, open the project's Data API
settings and set **Max rows** to `10000` (the default is `1000`, the local
stack uses `10000`).

The dashboard loads all readings of the selected period in one request.
With the default of 1000 rows, longer periods or several trees at once lose
their oldest readings without a warning, so the chart starts later than the
selected start date.

Under **Authentication → URL Configuration**, set **Site URL** to the address
the application runs at (for example `https://newsflow.example.org`) and add
the same address followed by `/**` to **Redirect URLs**. The password reset
email builds its link from the Site URL; a new project starts with
`http://localhost:3000`, so without this change every reset link points to
localhost. The redirect URL is only used if the default email template is
still active.

A hosted project needs an SMTP server of your own (see
[Useful commands](#useful-commands) and
[Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)).
Supabase's built-in mail service is meant for testing: it sends only a few
emails per hour and only to the addresses of the project's team members, so
password reset emails would not reach regular users.

The password reset email also has to be set up by hand: under
**Authentication → Email Templates → Reset password**, paste the content of
`supabase/templates/recovery.html` and set the subject to
`News Flow: Passwort zurücksetzen`. Without it, the project sends Supabase's
default English email, whose link only works in the browser that requested
the reset.

Under **Authentication → Sign In / Providers**, turn off **Allow new users to
sign up**, as in the local stack. Logins are created by an administrator (see
[Sign in](#4-sign-in)), which still works with sign-up turned off. The anon key
is public, so with sign-up on, anyone can create a login through the Supabase
Auth API; such a login has no role and sees no data, but it still ends up in
your project and can trigger emails.

Set the same password policy as the local stack under **Authentication → Sign
In / Providers → Email**: minimum length `8` and the requirement "Lowercase,
uppercase letters and digits". The form for setting a new password checks
these rules; with a weaker policy on the project, the form is stricter than
necessary, with a stronger one, passwords that pass the form are rejected.

The maps load their tiles from the OpenStreetMap tile servers. They are a
free, best-effort service without availability guarantees, and heavy use can
be blocked without notice. That is fine for a small number of users; for a
larger deployment, use a tile provider of your own (`OSM_TILE_URL` in
`lib/leaflet/map-config.ts`) and follow the
[OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
in the meantime.

## Project structure

```
app/                 Routes (Next.js App Router)
  auth/              Login, callback, forgot and reset password
  overview/          Map and table
  dashboard/         Charts and details per tree
  admin/             Tree, sensor, area and irrigation strategy administration
components/
  ui/                shadcn/ui primitives
  layout/            Header, navigation, footer
  features/          Larger reusable components (map, date picker, ...)
lib/
  supabase/          Supabase clients, middleware helper, generated types
  utils/             Shared helper functions
  types/             Types shared across files
  validations/       Zod schemas
providers/           React context providers
supabase/
  migrations/        Database schema, views and row level security
  scripts/           SQL scripts run by hand (removing the demo data)
  templates/         Email templates (password reset)
  seed.sql           Fictional demo data for local development
  config.toml        Local Supabase configuration
docs/                Developer documentation, see below
```

Each route follows the same split: `page.tsx` as the entry point, an optional
client component for interactive logic, `action.ts` with the route's server
actions, and a `components/` folder for components used only by that route.
Code used by more than one route lives in the shared folders.

## Documentation

| Document | Content |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Request flow from middleware to page, data access, adding a page |
| [docs/data-model.md](docs/data-model.md) | Tables and views, coordinates, site age and targets, data quality rules |
| [docs/security-auth-rls.md](docs/security-auth-rls.md) | Sign-in, roles, middleware rules and row level security |

## Contributing

Coding conventions, naming rules and the contribution workflow are described in
[CONTRIBUTING.md](CONTRIBUTING.md). Please read it before you start developing.

## Git hooks

[Lefthook](https://lefthook.dev/) runs Biome on the staged files before every
commit. The commit is rejected if Biome reports a problem; nothing is changed
automatically. Run `npm run format` (or fix the reported issue) and commit
again.

The hooks are installed by `npm install`. If they are missing, run
`npx lefthook install`.

## License

Copyright © 2026 Fraunhofer-Gesellschaft, Fraunhofer FIT

NEWS FLOW is licensed under the
[GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only). It is
distributed without any warranty; see sections 15 and 16 of the license.

The AGPL requires that every user of a running instance can get its source
code. The "Quellcode" link in the footer covers this; it points to this
repository by default. If you deploy a modified version, set
`NEXT_PUBLIC_SOURCE_CODE_URL` to the public source code of your version.

The map marker images in `public/leaflet/markers/` come from
[leaflet-color-markers](https://github.com/pointhi/leaflet-color-markers) and
[Leaflet](https://github.com/Leaflet/Leaflet) and are licensed under the
BSD 2-Clause License; see [`public/leaflet/markers/LICENSE`](public/leaflet/markers/LICENSE).

[`SPDX_news-flow.spdx.json`](SPDX_news-flow.spdx.json) is a software bill of
materials in SPDX format. It lists the runtime dependencies and their
licenses.
