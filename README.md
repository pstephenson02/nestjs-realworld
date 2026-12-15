# Conduit API

A standalone Express and TypeScript implementation of the [RealWorld](https://github.com/gothinkster/realworld) Conduit API. It uses Prisma with SQLite for users, articles, comments, tags, profiles, and favorites.

## Setup

Use Node.js 22. This project was verified on Node.js 22.21.0; install dependencies with the same Node version you use to run the app, because SQLite uses a native binding.

```sh
npm ci
cp .env.example .env
# Replace JWT_SECRET in .env with a private signing secret.
npm run setup
npm run start:dev
```

`npm run setup` generates the Prisma client and creates or updates the SQLite schema at `DATABASE_URL`. The example points at `file:./prisma/dev.db`. Set `JWT_SECRET` before starting the server. Set `PORT` to override the default `3000`.

Use `npm start` to run without watch mode, or `npm run start:debug` to watch with the Node inspector enabled. To run the compiled app:

```sh
npm run build
npm run start:prod
```

## API documentation

Swagger UI is available at `http://localhost:3000/api`. The OpenAPI document is also served at `/api-json` and `/api-yaml`. The preserved OpenAPI snapshot describes Bearer auth; send `Authorization: Token <jwt>` for authenticated API requests.

## Tests and tooling

```sh
npm test           # HTTP integration tests with isolated temporary SQLite databases
npm run test:cov   # the same tests with coverage
npm run lint
npm run format
```
