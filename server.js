import express from 'express'
import cors from 'cors'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const app = express()
const port = process.env.PORT || 3001
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataFile = path.join(__dirname, 'data', 'movies.json')

app.use(cors())
app.use(express.json())

async function readMovies() {
  try {
    return JSON.parse(await fs.readFile(dataFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

async function writeMovies(movies) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true })
  const tempFile = `${dataFile}.${process.pid}.tmp`
  await fs.writeFile(tempFile, JSON.stringify(movies, null, 2))
  await fs.rename(tempFile, dataFile)
}

function validateMovie(movie, partial = false) {
  if (!partial && (!movie.title || !movie.title.trim())) {
    return 'Movie title is required.'
  }
  if (movie.status && !['PLANNED', 'WATCHING', 'WATCHED'].includes(movie.status)) {
    return 'Status must be PLANNED, WATCHING or WATCHED.'
  }
  if (movie.rating !== undefined && movie.rating !== null && movie.rating !== '' &&
      (!Number.isInteger(Number(movie.rating)) || Number(movie.rating) < 1 || Number(movie.rating) > 10)) {
    return 'Rating must be a whole number from 1 to 10.'
  }
  if (movie.releaseYear !== undefined && movie.releaseYear !== '' &&
      (!Number.isInteger(Number(movie.releaseYear)) || Number(movie.releaseYear) < 1888)) {
    return 'Release year is invalid.'
  }
  if (movie.duration !== undefined && movie.duration !== '' &&
      (!Number.isInteger(Number(movie.duration)) || Number(movie.duration) < 1)) {
    return 'Duration must be a positive number.'
  }
  return null
}

app.get('/api/movies', async (req, res, next) => {
  try {
    let movies = await readMovies()
    const { search, genre, year, status, rating, favorite } = req.query
    if (search) movies = movies.filter((movie) => movie.title.toLowerCase().includes(search.toLowerCase()))
    if (genre) movies = movies.filter((movie) => movie.genre?.toLowerCase() === genre.toLowerCase())
    if (year) movies = movies.filter((movie) => String(movie.releaseYear) === String(year))
    if (status) movies = movies.filter((movie) => movie.status === status)
    if (rating) movies = movies.filter((movie) => Number(movie.rating) >= Number(rating))
    if (favorite === 'true') movies = movies.filter((movie) => movie.isFavorite)
    res.json(movies)
  } catch (error) { next(error) }
})

app.get('/api/movies/:id', async (req, res, next) => {
  try {
    const movie = (await readMovies()).find((item) => item.id === req.params.id)
    if (!movie) return res.status(404).json({ message: 'Movie not found.' })
    res.json(movie)
  } catch (error) { next(error) }
})

app.post('/api/movies', async (req, res, next) => {
  try {
    const error = validateMovie(req.body)
    if (error) return res.status(400).json({ message: error })
    const movies = await readMovies()
    const movie = {
      id: crypto.randomUUID(),
      title: req.body.title.trim(),
      releaseYear: req.body.releaseYear ? Number(req.body.releaseYear) : null,
      genre: req.body.genre?.trim() || '',
      duration: req.body.duration ? Number(req.body.duration) : null,
      director: req.body.director?.trim() || '',
      posterUrl: req.body.posterUrl?.trim() || '',
      description: req.body.description?.trim() || '',
      status: req.body.status || 'PLANNED',
      rating: req.body.rating ? Number(req.body.rating) : null,
      review: req.body.review?.trim() || '',
      isFavorite: Boolean(req.body.isFavorite),
      addedDate: req.body.addedDate || new Date().toISOString().slice(0, 10),
      watchedDate: req.body.status === 'WATCHED' ? (req.body.watchedDate || new Date().toISOString().slice(0, 10)) : '',
    }
    movies.unshift(movie)
    await writeMovies(movies)
    res.status(201).json(movie)
  } catch (error) { next(error) }
})

app.put('/api/movies/:id', async (req, res, next) => {
  try {
    const error = validateMovie(req.body, true)
    if (error) return res.status(400).json({ message: error })
    const movies = await readMovies()
    const index = movies.findIndex((item) => item.id === req.params.id)
    if (index === -1) return res.status(404).json({ message: 'Movie not found.' })
    const existing = movies[index]
    const status = req.body.status ?? existing.status
    const updated = {
      ...existing,
      ...req.body,
      title: req.body.title !== undefined ? req.body.title.trim() : existing.title,
      releaseYear: req.body.releaseYear === '' || req.body.releaseYear === null ? null : (req.body.releaseYear !== undefined ? Number(req.body.releaseYear) : existing.releaseYear),
      duration: req.body.duration === '' || req.body.duration === null ? null : (req.body.duration !== undefined ? Number(req.body.duration) : existing.duration),
      rating: req.body.rating === '' || req.body.rating === null ? null : (req.body.rating !== undefined ? Number(req.body.rating) : existing.rating),
      status,
      watchedDate: status === 'WATCHED'
        ? (req.body.watchedDate || existing.watchedDate || new Date().toISOString().slice(0, 10))
        : '',
    }
    movies[index] = updated
    await writeMovies(movies)
    res.json(updated)
  } catch (error) { next(error) }
})

app.delete('/api/movies/:id', async (req, res, next) => {
  try {
    const movies = await readMovies()
    const remaining = movies.filter((item) => item.id !== req.params.id)
    if (remaining.length === movies.length) return res.status(404).json({ message: 'Movie not found.' })
    await writeMovies(remaining)
    res.status(204).send()
  } catch (error) { next(error) }
})

app.get('/api/statistics', async (req, res, next) => {
  try {
    const movies = await readMovies()
    const watched = movies.filter((movie) => movie.status === 'WATCHED')
    const ratings = watched.map((movie) => Number(movie.rating)).filter(Boolean)
    const genreMap = {}
    movies.forEach((movie) => {
      if (movie.genre) genreMap[movie.genre] = (genreMap[movie.genre] || 0) + 1
    })
    const activityMap = {}
    watched.forEach((movie) => {
      if (movie.watchedDate) {
        const month = movie.watchedDate.slice(0, 7)
        activityMap[month] = (activityMap[month] || 0) + 1
      }
    })
    res.json({
      totalMovies: movies.length,
      watchedCount: watched.length,
      watchlistCount: movies.filter((movie) => movie.status !== 'WATCHED').length,
      favoritesCount: movies.filter((movie) => movie.isFavorite).length,
      averageRating: ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : '0.0',
      totalWatchTime: watched.reduce((sum, movie) => sum + (Number(movie.duration) || 0), 0),
      genres: Object.entries(genreMap).map(([name, value]) => ({ name, value })),
      activity: Object.entries(activityMap).map(([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)),
    })
  } catch (error) { next(error) }
})

const distDirectory = path.join(__dirname, 'dist')
app.use(express.static(distDirectory))
app.get(/^(?!\/api).*/, (req, res, _next) => {
  fs.access(path.join(distDirectory, 'index.html'))
    .then(() => res.sendFile(path.join(distDirectory, 'index.html')))
    .catch(() => res.status(404).json({ message: 'Frontend build not found. Run npm run build first.' }))
})

app.use((error, req, res, _next) => {
  console.error(error)
  res.status(500).json({ message: 'The server encountered an unexpected error.' })
})

app.listen(port, () => console.log(`Movie Watchlist API running at http://localhost:${port}`))
