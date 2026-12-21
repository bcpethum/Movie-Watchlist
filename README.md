# Movie Watchlist

A personal full-stack movie collection built with React, Express, and JSON file storage.

## Features

- Create, edit, view, and delete movie records
- Track PLANNED, WATCHING, and WATCHED statuses
- Ratings, reviews, favorites, and watched dates
- Search and filter by title, genre, year, status, and rating
- Dashboard, watchlist, watched, favorites, and statistics pages
- Responsive desktop and mobile interface

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run server
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies API requests to `http://localhost:3001`.

To serve a production build:

```bash
npm run build
npm run server
```

Then open `http://localhost:3001`.

## API

- `GET /api/movies`
- `GET /api/movies/:id`
- `POST /api/movies`
- `PUT /api/movies/:id`
- `DELETE /api/movies/:id`
- `GET /api/statistics`

Movie records persist in `data/movies.json`.
# Movie-Watchlist
