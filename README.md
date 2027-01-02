# wecamp-fe

## Project Overview

`wecamp-fe` currently includes a dashboard layout, a sample users data table, authentication route scaffolding, API/token handling, and English/Vietnamese localization.

### Main Technologies

- **Next.js 16** (App Router) with React 19
- **TypeScript** (strict mode)
- **Tailwind CSS 4** with shadcn/ui and Base UI components
- **TanStack Query** and **TanStack Table**
- **React Hook Form** and **Zod**
- **Zustand** for client state
- **Axios** for API requests
- **next-intl** for internationalization
- **next-themes** for theme switching

## Getting Started

### Prerequisites

- **Node.js** 22 (the version used in CI)
- **pnpm** 10.30.2 (declared in `package.json`)

If pnpm is not installed, follow the official guide: https://pnpm.io/installation

### Installation

```bash
git clone <repository-url>
cd wecamp-fe
pnpm i
```

Installing dependencies also runs the `prepare` script, which installs the Husky Git hooks.

### Environment Variables

```env
NEXT_PUBLIC_API_URL=<your-api-base-url>
NEXT_PUBLIC_CARTO_API_KEY=<your-carto-api-key>
```

See [`docs/CARTO_MAP_SETUP.md`](docs/CARTO_MAP_SETUP.md) for obtaining and configuring the CARTO Basemaps API key used by the clinic registration and admin clinic location maps.

### Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command      | Description                  |
| ------------ | ---------------------------- |
| `pnpm dev`   | Start the development server |
| `pnpm build` | Create a production build    |
| `pnpm start` | Start the production server  |
| `pnpm lint`  | Run ESLint                   |

## Docker

The production image uses Next.js standalone output and runs as a non-root user on port `3000` (`0.0.0.0:3000`).

### Build the Image

`NEXT_PUBLIC_*` variables are embedded into the browser bundle during `next build`, so pass them as build arguments:

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:3001 \
  --build-arg NEXT_PUBLIC_CARTO_API_KEY=<your-carto-api-key> \
  -t petcare-frontend:1.0.0 .
```

- `NEXT_PUBLIC_API_URL` must be reachable from the user's browser. For local Docker deployment use `http://localhost:3001`, not `http://backend:3001` (the `backend` hostname only resolves inside the Compose network).
- `NEXT_PUBLIC_CARTO_API_KEY` is the public client-side basemap key described in [`docs/CARTO_MAP_SETUP.md`](docs/CARTO_MAP_SETUP.md).
- Never put private secrets in `NEXT_PUBLIC_*` variables because they are exposed to the browser.
- Because these values are inlined at build time, changing container runtime environment variables will not update the bundle. Rebuild the image to change them.

### Run the Container

```bash
docker run --name petcare-frontend \
  -p 3000:3000 \
  -e NODE_ENV=production \
  --restart unless-stopped \
  petcare-frontend:1.0.0
```

Open [http://localhost:3000](http://localhost:3000). The full Docker Compose stack is maintained in the separate deployment repository.

### Tag and Push to Docker Hub

```bash
docker login
docker tag petcare-frontend:1.0.0 <dockerhub-username>/petcare-frontend:1.0.0
docker push <dockerhub-username>/petcare-frontend:1.0.0
```

(Replace `<dockerhub-username>` with your Docker Hub username; credentials are never stored in this repository.)

## Project Structure

```text
app/                 Next.js App Router routes and layouts
  (auth)/            Authentication route group
  (index)/           Dashboard route group
features/            Feature modules (currently empty)
components/          Shared components
  ui/                Reusable UI primitives
  layout/            Shared app shell components
  table/             Shared data-table components
  providers/         App-wide providers
hooks/               Shared custom hooks
api/                 Axios client, query client, and API services
stores/              Zustand stores
lib/                 Shared helpers and error types
utils/               Small shared utilities
i18n/                next-intl request configuration
messages/            English and Vietnamese translation files
scripts/             Repository tooling and commit-message validation
public/              Static assets
```

The `@/*` import alias maps to the project root.

### Feature-based Architecture

- Keep feature-specific code inside its feature directory under `features/<feature-name>/`.
- Colocate a feature's components, hooks, API calls, types, and constants within that feature.
- Move code to `components/`, `hooks/`, `lib/`, or `utils/` only when it is reused across features.
- Avoid unnecessary dependencies between features.
- The `features/` directory is reserved for feature modules and is currently empty. New feature code should be added there.

## Naming Conventions

| File Type             | Convention         | Example                  |
| --------------------- | ------------------ | ------------------------ |
| React Components      | PascalCase         | `UserProfile.tsx`        |
| Custom Hooks          | kebab-case         | `use-users.ts`           |
| Utilities             | kebab-case         | `format-date.ts`         |
| Types                 | kebab-case         | `user.types.ts`          |
| Constants             | kebab-case         | `user.constants.ts`      |
| Next.js Special Files | Next.js convention | `page.tsx`, `layout.tsx` |

## Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

The repository also requires a Jira issue key in the commit description. The effective format is:

```text
<type>[optional scope][!]: <JIRA-KEY> <description>
```

Allowed commit types:

- `feat`: Introduce a new feature.
- `fix`: Fix a bug.
- `docs`: Documentation changes.
- `style`: Code formatting without logic changes.
- `refactor`: Code restructuring.
- `test`: Add or update tests.
- `chore`: Maintenance tasks.
- `perf`: Performance improvements.
- `build`: Build system or dependency changes.
- `ci`: CI/CD configuration changes.

The commit-message validator also accepts `revert`.

Examples:

```text
feat(auth): BOOK-123 add login functionality
fix(user): BOOK-456 handle missing user data
docs: BOOK-789 update README
chore: BOOK-101 update dependencies
feat(api)!: BOOK-789 update API response
```

### Commit Validation

- The Husky `commit-msg` hook runs `scripts/validate-commit-msg.mjs` on every commit.
- The hook validates the Conventional Commits format, requires a Jira issue key in the description, and checks `BREAKING CHANGE:` footer formatting when present.
- The GitHub Actions workflow in `.github/workflows/commit-lint.yml` validates every commit in a pull request targeting `main`.

## Development Guidelines

- Follow the feature-based architecture and keep code within its corresponding feature.
- Avoid unnecessary cross-feature dependencies.
- Reuse shared components, hooks, and utilities when appropriate.
- Maintain TypeScript type safety and keep the project passing `pnpm lint`.
- Use clear and consistent naming.
- Never commit `.env` files, credentials, or sensitive information.
