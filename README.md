# Codebreakers Pairing Hub

A mobile-first WhatsApp-style pairing website for Codebreakers.

## Deploy to Heroku

[![Deploy](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/dark-saints/codebreakers-pairing)

Press the **Deploy** button, choose your Heroku app name, and press **Deploy app**. No configuration fields are required by this repository.

The GitHub repository must be public for Heroku's standard Deploy button to access it.

## Important

Heroku provides the website and web process. Heroku's normal filesystem is temporary, so real WhatsApp authentication and session storage require a persistent database or external storage. This repository's lifecycle demo uses in-memory storage and is not a production WhatsApp worker.

## Local development

```bash
pnpm install
pnpm dev
```

## Heroku deployment (no database required)

This pairing hub can start in demo mode without `DATABASE_URL` or any database add-on.
The Heroku build runs `pnpm run build` through `heroku-postbuild`, and the web process
starts the compiled Express server with `npm start`. Do not add a PostgreSQL or MySQL
`DATABASE_URL` for the pairing-hub demo.

The built-in pairing endpoint stores temporary demo requests in memory; it is not a
WhatsApp Web connection or persistent session store.
