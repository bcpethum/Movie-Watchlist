import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import {
  BarChart3, ChevronRight, Clock3, Heart, LayoutDashboard, Library, Menu,
  Pencil, Plus, Search, Star, Trash2, TrendingUp, X,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import './App.css'

const API = '/api'
const emptyMovie = {
  title: '', releaseYear: '', genre: '', duration: '', director: '',
  posterUrl: '', description: '', status: 'PLANNED', rating: '',
  review: '', isFavorite: false, watchedDate: '',
}

function AppShell() {
  const [movies, setMovies] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)

  async function loadMovies() {
    setLoading(true)
    setError('')
    try {
      const [moviesResponse, statsResponse] = await Promise.all([
        axios.get(`${API}/movies`),
        axios.get(`${API}/statistics`),
      ])
      setMovies(moviesResponse.data)
      setStats(statsResponse.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your movie collection.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function fetchInitialData() {
      try {
        const [moviesResponse, statsResponse] = await Promise.all([
          axios.get(`${API}/movies`),
          axios.get(`${API}/statistics`),
        ])
        if (active) {
          setMovies(moviesResponse.data)
          setStats(statsResponse.data)
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Unable to load your movie collection.')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchInitialData()
    return () => { active = false }
  }, [])

  async function saveMovie(movie) {
    if (editing) await axios.put(`${API}/movies/${editing.id}`, movie)
    else await axios.post(`${API}/movies`, movie)
    setFormOpen(false)
    setEditing(null)
    await loadMovies()
  }

  async function deleteMovie(id) {
    if (!window.confirm('Remove this movie from your collection?')) return
    await axios.delete(`${API}/movies/${id}`)
    await loadMovies()
  }

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(movie) {
    setEditing(movie)
    setFormOpen(true)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <span>Movie Watchlist</span>
          <button className="icon-button close-nav" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>
        <nav onClick={() => setMobileNav(false)}>
          <NavLink to="/" end><LayoutDashboard size={19} /><span>Dashboard</span></NavLink>
          <NavLink to="/movies"><Library size={19} /><span>All movies</span></NavLink>
          <NavLink to="/watchlist"><Clock3 size={19} /><span>Watchlist</span></NavLink>
          <NavLink to="/watched"><Star size={19} /><span>Watched</span></NavLink>
          <NavLink to="/favorites"><Heart size={19} /><span>Favorites</span></NavLink>
          <NavLink to="/statistics"><BarChart3 size={19} /><span>Statistics</span></NavLink>
        </nav>
        <button className="sidebar-add" onClick={openAdd}><Plus size={18} /> Add movie</button>
      </aside>
      {mobileNav && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main>
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMobileNav(true)}><Menu size={22} /></button>
          <button className="add-button" onClick={openAdd}><Plus size={18} /> <span>Add movie</span></button>
        </header>
        {error && <div className="error-banner">{error}<button onClick={loadMovies}>Retry</button></div>}
        {loading ? (
          <div className="loading-state"><span className="spinner" />Loading collection...</div>
        ) : (
          <Routes>
            <Route path="/" element={<Dashboard movies={movies} stats={stats} openEdit={openEdit} />} />
            <Route path="/movies" element={<MovieCollection movies={movies} stats={stats} openAdd={openAdd} openEdit={openEdit} deleteMovie={deleteMovie} />} />
            <Route path="/watchlist" element={<MovieCollection movies={movies.filter((movie) => movie.status !== 'WATCHED')} view="Watchlist" openAdd={openAdd} openEdit={openEdit} deleteMovie={deleteMovie} />} />
            <Route path="/watched" element={<MovieCollection movies={movies.filter((movie) => movie.status === 'WATCHED')} view="Watched" openAdd={openAdd} openEdit={openEdit} deleteMovie={deleteMovie} />} />
            <Route path="/favorites" element={<MovieCollection movies={movies.filter((movie) => movie.isFavorite)} view="Favorites" openAdd={openAdd} openEdit={openEdit} deleteMovie={deleteMovie} />} />
            <Route path="/statistics" element={<Statistics stats={stats} movies={movies} />} />
            <Route path="/movies/:id" element={<MovieDetails movies={movies} openEdit={openEdit} deleteMovie={deleteMovie} />} />
          </Routes>
        )}
      </main>

      {formOpen && (
        <MovieForm movie={editing} onClose={() => { setFormOpen(false); setEditing(null) }} onSave={saveMovie} />
      )}
    </div>
  )
}

function PageHeading({ title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </div>
  )
}

function Dashboard({ movies, stats, openEdit }) {
  const navigate = useNavigate()
  return (
    <div className="content">
      <PageHeading title="Dashboard" subtitle="Your movie collection at a glance" />
      <section className="stats-grid">
        <StatCard label="Total movies" value={stats?.totalMovies || 0} icon={<Library />} />
        <StatCard label="Watched" value={stats?.watchedCount || 0} icon={<Star />} />
        <StatCard label="Watchlist" value={stats?.watchlistCount || 0} icon={<Clock3 />} />
        <StatCard label="Avg. rating" value={stats?.averageRating || '0.0'} icon={<TrendingUp />} />
      </section>
      <section className="section-block">
        <div className="section-heading"><h2>Recently added</h2><button onClick={() => navigate('/movies')}>View all <ChevronRight size={16} /></button></div>
        <div className="movie-grid">
          {[...movies].sort((a, b) => b.addedDate.localeCompare(a.addedDate)).slice(0, 6).map((movie) => (
            <MovieCard key={movie.id} movie={movie} openEdit={openEdit} />
          ))}
        </div>
      </section>
    </div>
  )
}

function StatCard({ label, value, icon }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div><p>{label}</p><strong>{value}</strong></div>
    </article>
  )
}

function MovieCollection({ movies, view = 'All movies', openAdd, openEdit, deleteMovie }) {
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [year, setYear] = useState('')
  const [status, setStatus] = useState('')
  const [rating, setRating] = useState('')

  const genres = [...new Set(movies.map((movie) => movie.genre).filter(Boolean))]
  const years = [...new Set(movies.map((movie) => movie.releaseYear).filter(Boolean))].sort((a, b) => b - a)
  const filtered = useMemo(() => movies.filter((movie) =>
    (!search || movie.title.toLowerCase().includes(search.toLowerCase())) &&
    (!genre || movie.genre === genre) &&
    (!year || String(movie.releaseYear) === year) &&
    (!status || movie.status === status) &&
    (!rating || Number(movie.rating) >= Number(rating))
  ), [movies, search, genre, year, status, rating])

  function clearFilters() {
    setSearch(''); setGenre(''); setYear(''); setStatus(''); setRating('')
  }

  return (
    <div className="content">
      <PageHeading title={view} subtitle={`${filtered.length} ${filtered.length === 1 ? 'movie' : 'movies'} in this view`} action={<button className="add-button" onClick={openAdd}><Plus size={18} /> Add movie</button>} />
      <div className="filters">
        <label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title..." /></label>
        <select value={genre} onChange={(event) => setGenre(event.target.value)}><option value="">All genres</option>{genres.map((item) => <option key={item}>{item}</option>)}</select>
        <select value={year} onChange={(event) => setYear(event.target.value)}><option value="">All years</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        {view === 'All movies' && <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option>PLANNED</option><option>WATCHING</option><option>WATCHED</option></select>}
        <select value={rating} onChange={(event) => setRating(event.target.value)}><option value="">Any rating</option>{[10, 9, 8, 7, 6, 5].map((item) => <option key={item} value={item}>{item}+ rating</option>)}</select>
        {(search || genre || year || status || rating) && <button className="clear-button" onClick={clearFilters}>Clear</button>}
      </div>
      {filtered.length ? (
        <div className="movie-grid">
          {filtered.map((movie) => <MovieCard key={movie.id} movie={movie} openEdit={openEdit} deleteMovie={deleteMovie} />)}
        </div>
      ) : (
        <EmptyState title="No movies found" text="Try changing your filters or add a new movie." onAdd={openAdd} />
      )}
    </div>
  )
}

function MovieCard({ movie, openEdit }) {
  const navigate = useNavigate()
  return (
    <article className="movie-card" onClick={() => navigate(`/movies/${movie.id}`)}>
      <div className="poster">
        {movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title} /> : <div className="poster-placeholder">{movie.title}</div>}
        <span className={`status-badge ${movie.status.toLowerCase()}`}>{movie.status}</span>
        {movie.isFavorite && <span className="favorite-badge"><Heart size={14} fill="currentColor" /></span>}
      </div>
      <div className="movie-card-info">
        <h3>{movie.title}</h3>
        <p>{movie.releaseYear || 'Unknown'} · {movie.genre || 'Uncategorized'}</p>
        <div className="card-footer">
          {movie.rating ? <span className="rating"><Star size={15} fill="currentColor" /> {movie.rating}/10</span> : <span className="unrated">Not rated</span>}
          <button className="card-edit" title="Edit movie" onClick={(event) => { event.stopPropagation(); openEdit(movie) }}><Pencil size={15} /></button>
        </div>
      </div>
    </article>
  )
}

function MovieDetails({ movies, openEdit, deleteMovie }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const movie = movies.find((item) => item.id === id)
  if (!movie) return <EmptyState title="Movie not found" text="This movie may have been removed." onAdd={() => navigate('/movies')} />
  return (
    <div className="content detail-content">
      <button className="back-button" onClick={() => navigate(-1)}>← Back</button>
      <div className="detail-layout">
        <div className="detail-poster">
          {movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title} /> : <div className="poster-placeholder">{movie.title}</div>}
        </div>
        <div className="detail-info">
          <div className="detail-title-row">
            <div><span className={`status-badge ${movie.status.toLowerCase()}`}>{movie.status}</span><h1>{movie.title}</h1></div>
            {movie.isFavorite && <Heart className="detail-favorite" fill="currentColor" />}
          </div>
          <p className="detail-meta">{movie.releaseYear || 'Unknown year'} · {movie.genre || 'Uncategorized'} · {movie.duration ? `${movie.duration} min` : 'Runtime unknown'}</p>
          {movie.director && <p className="director">Directed by <strong>{movie.director}</strong></p>}
          <p className="description">{movie.description || 'No description added.'}</p>
          {movie.rating && <div className="detail-rating"><Star fill="currentColor" /><strong>{movie.rating}</strong><span>/10</span></div>}
          {movie.review && <div className="review-box"><h3>My review</h3><p>{movie.review}</p></div>}
          {movie.watchedDate && <p className="watched-date"><Clock3 size={16} /> Watched on {new Date(`${movie.watchedDate}T00:00:00`).toLocaleDateString()}</p>}
          <div className="detail-actions">
            <button className="add-button" onClick={() => openEdit(movie)}><Pencil size={17} /> Edit movie</button>
            <button className="danger-button" onClick={async () => { await deleteMovie(movie.id); navigate('/movies') }}><Trash2 size={17} /> Delete</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Statistics({ stats }) {
  const genreColors = ['#e50914', '#facc15', '#4f46e5', '#22c55e', '#38bdf8', '#a78bfa']

  return (
    <div className="content">
      <PageHeading title="Statistics" subtitle="Insights about your viewing habits" />
      <section className="stats-grid">
        <StatCard label="Watch time" value={`${Math.floor((stats?.totalWatchTime || 0) / 60)}h`} icon={<Clock3 />} />
        <StatCard label="Movies watched" value={stats?.watchedCount || 0} icon={<Star />} />
        <StatCard label="Favorites" value={stats?.favoritesCount || 0} icon={<Heart />} />
        <StatCard label="Avg. rating" value={stats?.averageRating || '0.0'} icon={<TrendingUp />} />
      </section>
      <section className="charts-grid">
        <article className="chart-card">
          <h2>Genres</h2>
          {stats?.genres?.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stats.genres} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>
                    {stats.genres.map((entry, index) => <Cell key={entry.name} fill={genreColors[index % genreColors.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="chart-legend">
                {stats.genres.map((item, index) => <span key={item.name}><i style={{ background: genreColors[index % genreColors.length] }} />{item.name}</span>)}
              </div>
            </div>
          ) : <EmptyChart text="No genre data yet" />}
        </article>
        <article className="chart-card">
          <h2>Viewing activity</h2>
          {stats?.activity?.length ? (
            <div className="chart-wrap bar-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.activity}>
                  <CartesianGrid stroke="#303b4d" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#9ba5b4', fontSize: 12 }} tickFormatter={(value) => value.slice(5)} />
                  <YAxis allowDecimals={false} tick={{ fill: '#9ba5b4', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#243044', border: '1px solid #39465a', borderRadius: 8 }} />
                  <Bar dataKey="count" fill="#e50914" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyChart text="No watch history yet" />}
        </article>
      </section>
    </div>
  )
}

function EmptyChart({ text }) {
  return <div className="empty-chart">{text}</div>
}

function EmptyState({ title, text, onAdd }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Library /></div>
      <h2>{title}</h2>
      <p>{text}</p>
      {onAdd && <button className="add-button" onClick={onAdd}><Plus size={18} /> Add a movie</button>}
    </div>
  )
}

function MovieForm({ movie, onClose, onSave }) {
  const [form, setForm] = useState(movie ? {
    ...movie,
    releaseYear: movie.releaseYear ?? '',
    duration: movie.duration ?? '',
    rating: movie.rating ?? '',
  } : emptyMovie)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave(form)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save the movie.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="movie-form-title">
        <div className="modal-heading">
          <div><p>{movie ? 'Update details' : 'New entry'}</p><h2 id="movie-form-title">{movie ? 'Edit movie' : 'Add a movie'}</h2></div>
          <button className="icon-button" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={submit}>
          {error && <div className="form-error">{error}</div>}
          <label className="full-field"><span>Title *</span><input required value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Enter movie title" /></label>
          <div className="form-grid">
            <label><span>Release year</span><input type="number" min="1888" value={form.releaseYear} onChange={(event) => update('releaseYear', event.target.value)} placeholder="2024" /></label>
            <label><span>Genre</span><input value={form.genre} onChange={(event) => update('genre', event.target.value)} placeholder="Sci-Fi" /></label>
            <label><span>Duration (minutes)</span><input type="number" min="1" value={form.duration} onChange={(event) => update('duration', event.target.value)} placeholder="120" /></label>
            <label><span>Director</span><input value={form.director} onChange={(event) => update('director', event.target.value)} placeholder="Director name" /></label>
          </div>
          <label className="full-field"><span>Poster URL</span><input type="url" value={form.posterUrl} onChange={(event) => update('posterUrl', event.target.value)} placeholder="https://..." /></label>
          <label className="full-field"><span>Description</span><textarea rows="3" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Write a short summary" /></label>
          <div className="form-grid">
            <label><span>Status</span><select value={form.status} onChange={(event) => update('status', event.target.value)}><option>PLANNED</option><option>WATCHING</option><option>WATCHED</option></select></label>
            <label><span>Personal rating</span><select value={form.rating} onChange={(event) => update('rating', event.target.value)}><option value="">Not rated</option>{Array.from({ length: 10 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}/10</option>)}</select></label>
          </div>
          {form.status === 'WATCHED' && <label className="full-field"><span>Watched date</span><input type="date" value={form.watchedDate || ''} onChange={(event) => update('watchedDate', event.target.value)} /></label>}
          <label className="full-field"><span>Personal review</span><textarea rows="3" value={form.review} onChange={(event) => update('review', event.target.value)} placeholder="Share your thoughts" /></label>
          <label className="checkbox-field"><input type="checkbox" checked={form.isFavorite} onChange={(event) => update('isFavorite', event.target.checked)} /><span><Heart size={16} /> Mark as favorite</span></label>
          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="save-button" disabled={saving}>{saving ? 'Saving...' : movie ? 'Save changes' : 'Add movie'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
