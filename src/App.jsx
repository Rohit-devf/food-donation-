import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom"
import "./App.css"

import foodLogo from "./assets/food-logo.svg"

const AppContext = createContext(null)
const DONATIONS_KEY = "foodshare_donations_v3"
const USERS_KEY = "foodshare_accounts_v2"
const SESSION_KEY = "foodshare_session_v2"

const seedDonations = [
  { id: "seed-1", title: "Fresh vegetable meal boxes", type: "Cooked food", category: "Vegetarian", quantity: 8, location: "Indiranagar, Bengaluru", pickupTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(), details: "Freshly prepared rice, dal, and seasonal vegetables. Packed in sealed containers.", donorName: "Ananya S.", donorId: "community-1", status: "available", createdAt: Date.now() - 1000 * 60 * 35 },
  { id: "seed-2", title: "Seasonal fruit basket", type: "Fruits & vegetables", category: "Vegetarian", quantity: 5, location: "Koramangala, Bengaluru", pickupTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(), details: "Bananas, apples, and oranges. Please bring a reusable bag.", donorName: "Green Basket Cafe", donorId: "community-2", status: "available", createdAt: Date.now() - 1000 * 60 * 60 * 2 },
  { id: "seed-3", title: "Fresh bakery bread", type: "Bakery", category: "Vegetarian", quantity: 12, location: "Jayanagar, Bengaluru", pickupTime: new Date(Date.now() + 28 * 60 * 60 * 1000).toISOString(), details: "Assorted loaves baked this morning and stored in clean paper bags.", donorName: "The Daily Oven", donorId: "community-3", status: "available", createdAt: Date.now() - 1000 * 60 * 60 * 5 },
]

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function useFoodShare() {
  return useContext(AppContext)
}

function AppProvider({ children }) {
  const [donations, setDonations] = useState(() => readStorage(DONATIONS_KEY, seedDonations))
  const [users, setUsers] = useState(() => readStorage(USERS_KEY, []))
  const [user, setUser] = useState(() => readStorage(SESSION_KEY, null))

  useEffect(() => localStorage.setItem(DONATIONS_KEY, JSON.stringify(donations)), [donations])
  useEffect(() => localStorage.setItem(USERS_KEY, JSON.stringify(users)), [users])
  useEffect(() => {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    else localStorage.removeItem(SESSION_KEY)
  }, [user])

  const value = useMemo(() => ({ donations, setDonations, users, setUsers, user, setUser }), [donations, users, user])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

async function hashPassword(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("")
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function localDateTimeValue(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

const MIN_PICKUP_TIME = localDateTimeValue(new Date(Date.now() + 60_000))

function Header() {
  const { user, setUser } = useFoodShare()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  function logout() {
    setUser(null)
    setMenuOpen(false)
    navigate("/")
  }
  const close = () => setMenuOpen(false)
  return (
    <header className="site-header">
      <div className="nav-shell">
      <Link className="brand" to="/" onClick={close}>
        <span className="brand-mark">
          <img
            src={foodLogo}
            className="brand-logo"
            alt="Food Share logo"
          />
        </span>
        <span>
          food<span className="brand-accent">share</span>
        </span>
      </Link>
        <button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "✕" : "☰"}</button>
        <nav className={`main-nav ${menuOpen ? "is-open" : ""}`}>
          <NavLink to="/donations" onClick={close}>Find food</NavLink>
          <NavLink to="/about" onClick={close}>How it works</NavLink>
          {user ? <>
            <NavLink to="/dashboard" onClick={close}>My dashboard</NavLink>
            <NavLink to="/profile" onClick={close}>Profile & settings</NavLink>
            <button className="button button-quiet nav-mobile-only" onClick={logout}>Log out</button>
          </> : <NavLink to="/login" onClick={close}>Log in</NavLink>}
          <Link className="button button-small nav-cta" to={user ? "/donate" : "/register"} onClick={close}>{user ? "Donate food" : "Join FoodShare"}<span>↗</span></Link>
        </nav>
        {user && <button className="logout-link" onClick={logout}>Log out</button>}
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Link className="brand brand-light" to="/">
          <span className="brand-mark">
            <img
              src={foodLogo}
              className="brand-logo"
              alt="Food Share logo"
            />
          </span>
          <span>
            food<span className="brand-accent">share</span>
          </span>
        </Link>
        <p>Good food, finding good homes.</p>
        <Link to="/about">Our mission <span>↗</span></Link>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} FoodShare</span>
        <span>Demo mode · Your data stays in this browser</span>
      </div>
    </footer>
  )
}

function Layout() {
  return <><Header /><main className="main-content"><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/donations" element={<Donations />} />
    <Route path="/donations/:id" element={<DonationDetails />} />
    <Route path="/about" element={<About />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route element={<ProtectedRoute />}>
      <Route path="/donate" element={<Donate />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/profile" element={<ProfileSettings />} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes></main><Footer /></>
}

function Home() {
  const { donations } = useFoodShare()
  const availableCount = donations.filter(item => item.status === "available").length
  return <>
 <section className="hero-section">
  <div
    className="hero-copy"
    style={{ "--hero-logo": `url(${foodLogo})` }}
  >
    <span className="eyebrow">
      <span className="eyebrow-dot" /> FOOD SHARED, FUTURE CARED
    </span>

    <h1>
      Good food deserves<br />
      a <em>good home.</em>
    </h1>

    <p className="hero-description">
      Connect surplus food with neighbours who need it. A simple way to waste
      less, share more, and build a kinder community.
    </p>

    <div className="hero-actions">
      <Link className="button" to="/register">
        Start sharing <span>↗</span>
      </Link>

      <Link className="text-link" to="/donations">
        Explore available food <span>→</span>
      </Link>
    </div>

    <div className="community-note">
      <div className="avatar-stack">
        <span>A</span>
        <span>R</span>
        <span>M</span>
        <span>+</span>
      </div>
      <p>
        <strong>Small acts add up.</strong>
        <br />
        Join neighbours making a difference.
      </p>
    </div>
  </div>

  <div className="hero-visual">
    <img src="/icons.svg" alt="" className="hero-decor" />

    <div
      className="hero-photo"
      role="img"
      aria-label="A fresh, nourishing meal"
    >
      <div className="photo-label">
        <span className="photo-label-icon">✳</span>
        <span>
          <strong>Good food. Good neighbours.</strong>
          <small>Made possible by sharing.</small>
        </span>
      </div>
    </div>

    <div className="floating-note">
      <span>✳</span>
      <div>
        <strong>One meal at a time</strong>
        <small>Less waste, more care</small>
      </div>
    </div>
  </div>
</section>

<section className="impact-strip">
  <div className="impact-intro">
    <span className="eyebrow">A LITTLE GOES A LONG WAY</span>
    <p>
      There’s enough for everyone<br />
      when we share what we have.
    </p>
  </div>

  <div className="impact-item">
    <strong>{availableCount}</strong>
    <span>Food listings<br />open right now</span>
  </div>

  <div className="impact-item">
    <strong>{donations.filter(d => d.status === "completed").length}</strong>
    <span>Donations<br />shared</span>
  </div>

  <div className="impact-item">
    <strong>100%</strong>
    <span>Community<br />powered</span>
  </div>
</section>

<section className="home-section">
  <div className="section-heading">
    <div>
      <span className="eyebrow">A SIMPLE WAY TO HELP</span>
      <h2>Sharing starts here.</h2>
    </div>
    <Link className="text-link" to="/about">
      See how it works <span>→</span>
    </Link>
  </div>

  <div className="steps-grid">
    <article className="step-card">
      <span className="step-number">01</span>
      <span className="step-icon">♧</span>
      <h3>List what you can share</h3>
      <p>Tell your neighbours what food is available and when they can pick it up.</p>
    </article>

    <article className="step-card">
      <span className="step-number">02</span>
      <span className="step-icon">⌕</span>
      <h3>Find food close to you</h3>
      <p>Browse fresh listings and request a pickup that fits your day.</p>
    </article>

    <article className="step-card">
      <span className="step-number">03</span>
      <span className="step-icon">♡</span>
      <h3>Make a little more room</h3>
      <p>Coordinate directly, share a meal, and keep good food in good hands.</p>
    </article>
  </div>
</section>

<section className="home-cta">
  <span className="eyebrow">YOUR EXTRA CAN MEAN A LOT</span>
  <h2>Have something to share?</h2>
  <p>Someone nearby could be glad to receive it.</p>
  <Link className="button button-light" to="/register">
    Join the community <span>↗</span>
  </Link>
</section>

function ProtectedRoute() {
  const { user } = useFoodShare()
  const location = useLocation()
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

function AuthPage({ mode }) {
  const isRegister = mode === "register"
  const { users, setUsers, setUser } = useFoodShare()
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from || "/dashboard"
  const update = e => setForm(current => ({ ...current, [e.target.name]: e.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    const email = form.email.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Please enter a valid email address.")
    if (form.password.length < 8) return setError("Use a password with at least 8 characters.")
    setBusy(true)
    try {
      const passwordHash = await hashPassword(form.password)
      if (isRegister) {
        const name = form.name.trim()
        if (name.length < 2) return setError("Please enter your name.")
        if (form.password !== form.confirm) return setError("Your passwords do not match.")
        if (users.some(account => account.email === email)) return setError("An account with this email already exists. Try logging in.")
        const account = { id: makeId(), name, email, passwordHash, createdAt: Date.now(), preferences: { updates: true } }
        setUsers(current => [...current, account])
        setUser({ id: account.id, name: account.name, email: account.email })
      } else {
        const account = users.find(item => item.email === email)
        if (!account || account.passwordHash !== passwordHash) return setError("Email or password doesn’t match. Check your details or create an account.")
        setUser({ id: account.id, name: account.name, email: account.email })
      }
      navigate(destination, { replace: true })
    } catch {
      setError("Could not complete sign in. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-layout"><div className="auth-aside"><span className="eyebrow">A COMMUNITY THAT CARES</span><h1>{isRegister ? "Make room for good." : "Welcome back."}</h1><p>{isRegister ? "Your next small act of kindness is closer than you think." : "Your community is just a little more generous with you in it."}</p><div className="auth-quote"><span>“</span><p>Food is better when it brings people together.</p></div></div><div className="auth-panel"><span className="eyebrow">{isRegister ? "GET STARTED" : "YOUR FOODSHARE ACCOUNT"}</span><h2>{isRegister ? "Create your account" : "Log in to FoodShare"}</h2><p className="auth-subtitle">{isRegister ? "It only takes a moment to join in." : "Pick up where your community left off."}</p>{error && <div className="form-alert" role="alert">{error}</div>}<form className="stack-form" onSubmit={handleSubmit} noValidate>
    {isRegister && <label>Your name<input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="e.g. Aanya Sharma" required minLength={2} /></label>}
    <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={update} placeholder="you@example.com" required /></label>
    <label>Password<input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={form.password} onChange={update} placeholder="At least 8 characters" required minLength={8} /></label>
    {isRegister && <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={update} placeholder="Type your password again" required /></label>}
    <button className="button button-full" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Log in"}<span>↗</span></button>
  </form><p className="auth-switch">{isRegister ? "Already a member?" : "New to FoodShare?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p><p className="privacy-hint">Demo account is stored in this browser only.</p></div></section>
}

export function Donate() {
  const { user, setDonations } = useFoodShare()
  const [form, setForm] = useState({ title: "", type: "", category: "", quantity: "", pickupTime: "", location: "", details: "" })
  const [error, setError] = useState("")
  const navigate = useNavigate()
  const minPickup = MIN_PICKUP_TIME
  const update = e => setForm(current => ({ ...current, [e.target.name]: e.target.value }))
  function submit(event) {
    event.preventDefault()
    setError("")
    const missing = [
      ["food name", form.title], ["food type", form.type], ["food category", form.category],
      ["quantity", form.quantity], ["pickup time", form.pickupTime], ["pickup location", form.location], ["food notes", form.details],
    ].filter(([, value]) => !String(value).trim()).map(([label]) => label)
    if (missing.length) return setError(`Please complete every field before publishing. Missing: ${missing.join(", ")}.`)
    if (form.title.trim().length < 3 || form.title.trim().length > 80) return setError("Food name must be between 3 and 80 characters.")
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1 || Number(form.quantity) > 10_000) return setError("Quantity must be a whole number between 1 and 10,000.")
    if (form.location.trim().length < 3 || form.location.trim().length > 120) return setError("Pickup location must be between 3 and 120 characters.")
    if (form.details.trim().length < 8 || form.details.trim().length > 500) return setError("Food notes must be between 8 and 500 characters.")
    if (new Date(form.pickupTime).getTime() <= Date.now()) return setError("Pickup time must be in the future.")
    const newDonation = { id: makeId(), title: form.title.trim(), type: form.type, category: form.category, quantity: Number(form.quantity), pickupTime: new Date(form.pickupTime).toISOString(), location: form.location.trim(), details: form.details.trim(), donorName: user.name, donorId: user.id, status: "available", createdAt: Date.now() }
    setDonations(current => [newDonation, ...current])
    navigate("/dashboard", { state: { notice: "Your food listing is live. Thanks for sharing!" } })
  }
  return <section className="page-shell page-narrow"><Link className="back-link" to="/dashboard">← Back to dashboard</Link><div className="page-heading"><span className="eyebrow">PASS IT ON</span><h1>Share good food.</h1><p>Clear details help someone nearby collect your donation safely.</p></div><form className="surface-form" onSubmit={submit} noValidate><div className="form-section-title"><span className="section-icon">✳</span><div><h2>About the food</h2><p>Everything marked * is required.</p></div></div>{error && <div className="form-alert" role="alert">{error}</div>}
    <label>What are you sharing? *<input name="title" value={form.title} onChange={update} placeholder="e.g. Home-cooked lunch boxes" required maxLength={80} /></label>
    <div className="form-grid"><label>Food type *<select name="type" value={form.type} onChange={update} required><option value="">Choose a type</option><option>Cooked food</option><option>Packaged food</option><option>Fruits & vegetables</option><option>Bakery</option><option>Groceries</option><option>Other</option></select></label><label>Food category *<select name="category" value={form.category} onChange={update} required><option value="">Choose a category</option><option>Vegetarian</option><option>Non-vegetarian</option><option>Vegan</option></select></label></div>
    <div className="form-grid"><label>Servings or quantity *<input name="quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" value={form.quantity} onChange={update} placeholder="e.g. 6" required /></label><label>Pickup by *<input name="pickupTime" type="datetime-local" min={minPickup} value={form.pickupTime} onChange={update} onInput={update} required /></label></div>
    <label>Pickup location *<input name="location" value={form.location} onChange={update} placeholder="Neighbourhood, area or landmark" required maxLength={120} /></label>
    <label>Food and pickup notes *<textarea name="details" value={form.details} onChange={update} rows="4" minLength={8} maxLength={500} placeholder="Mention ingredients, packaging, or anything a recipient should know." required /></label>
    <div className="form-note"><span>♡</span><p>Only list food that is safe to share. Please pack it cleanly and include important ingredient information.</p></div><button className="button button-full">Publish food listing <span>↗</span></button>
  </form></section>
}

function Donations() {
  const { donations } = useFoodShare()
  const [query, setQuery] = useState("")
  const [type, setType] = useState("All food")
  const available = donations.filter(item => item.status === "available")
  const filtered = available.filter(item => (type === "All food" || item.type === type) && `${item.title} ${item.location} ${item.details}`.toLowerCase().includes(query.toLowerCase()))
  const types = ["All food", ...new Set(available.map(item => item.type))]
  return <section className="page-shell"><div className="page-heading page-heading-row"><div><span className="eyebrow">GOOD FOOD NEAR YOU</span><h1>Find your next meal.</h1><p>Browse what your neighbours have available to share.</p></div><Link className="button" to="/donate">Share food <span>↗</span></Link></div><div className="search-panel"><label className="search-box"><span>⌕</span><input aria-label="Search food or location" placeholder="Search food or neighbourhood" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Filter by food type" value={type} onChange={e => setType(e.target.value)}>{types.map(option => <option key={option}>{option}</option>)}</select><span className="result-count">{filtered.length} {filtered.length === 1 ? "listing" : "listings"}</span></div>{filtered.length ? <div className="listing-grid">{filtered.map(item => <DonationCard key={item.id} donation={item} />)}</div> : <div className="empty-state"><span>⌕</span><h2>No food found just yet</h2><p>Try another search, or check back soon for new listings.</p><button className="text-link" onClick={() => { setQuery(""); setType("All food") }}>Clear filters</button></div>}</section>
}

function DonationCard({ donation }) {
  const icons = { "Cooked food": "♨", "Packaged food": "▤", "Fruits & vegetables": "✿", Bakery: "♧", Groceries: "▦", Other: "✳" }
  return <article className="listing-card"><div className={`listing-art art-${donation.type.toLowerCase().split(" ")[0].replace(/[^a-z]/g, "")}`}><span>{icons[donation.type] || "✳"}</span><small>{donation.category}</small></div><div className="listing-body"><span className="listing-type">{donation.type}</span><h2>{donation.title}</h2><p className="listing-details">{donation.details}</p><div className="listing-meta"><span>♙ {donation.quantity} servings</span><span>⌖ {donation.location}</span></div><div className="listing-footer"><span className="donor-name"><span className="donor-avatar">{donation.donorName.charAt(0).toUpperCase()}</span>{donation.donorName}</span><Link className="text-link" to={`/donations/${donation.id}`}>Details <span>→</span></Link></div></div></article>
}

function DonationDetails() {
  const { donations, setDonations, user } = useFoodShare()
  const { id } = useParams()
  const navigate = useNavigate()
  const donation = donations.find(item => item.id === id)
  const [message, setMessage] = useState("")
  if (!donation) return <section className="page-shell"><div className="empty-state"><h2>We couldn’t find that listing.</h2><Link to="/donations" className="button">Browse available food</Link></div></section>
  const canRequest = donation.status === "available" && donation.donorId !== user?.id
  function requestFood() {
    if (!user) return navigate("/login", { state: { from: `/donations/${id}` } })
    setDonations(current => current.map(item => item.id === id ? { ...item, status: "requested", requesterId: user.id, requesterName: user.name } : item))
    setMessage("Request sent! You can see this request in your dashboard.")
  }
  return <section className="page-shell page-narrow"><Link className="back-link" to="/donations">← Back to available food</Link><article className="detail-card"><span className="eyebrow">COMMUNITY FOOD LISTING</span><div className="detail-symbol">✿</div><span className="listing-type">{donation.type} · {donation.category}</span><h1>{donation.title}</h1><p className="detail-description">{donation.details}</p><div className="detail-facts"><div><small>AVAILABLE SERVINGS</small><strong>{donation.quantity}</strong></div><div><small>PICKUP BY</small><strong>{new Date(donation.pickupTime).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</strong></div><div><small>PICKUP AREA</small><strong>{donation.location}</strong></div><div><small>SHARED BY</small><strong>{donation.donorName}</strong></div></div>{message && <div className="success-alert" role="status">{message}</div>}{canRequest ? <button className="button button-full" onClick={requestFood}>Request this food <span>↗</span></button> : donation.status === "available" ? <p className="form-note">This is your listing. Manage it from your dashboard.</p> : <div className="status-note">This listing is {donation.status}.</div>}</article></section>
}

function Dashboard() {
  const { donations, setDonations, user } = useFoodShare()
  const location = useLocation()
  const mine = donations.filter(item => item.donorId === user.id)
  const requests = donations.filter(item => item.requesterId === user.id)
  function update(id, status) { setDonations(current => current.map(item => item.id === id ? { ...item, status } : item)) }
  return <section className="page-shell"><div className="dashboard-heading"><div><span className="eyebrow">YOUR FOODSHARE</span><h1>Good to see you, {user.name.split(" ")[0]}.</h1><p>Here’s what’s happening in your community.</p></div><Link className="button" to="/donate">+ Share food</Link></div>{location.state?.notice && <div className="success-alert" role="status">{location.state.notice}</div>}<div className="dashboard-stats"><div><span>YOUR LISTINGS</span><strong>{mine.length}</strong></div><div><span>OPEN REQUESTS</span><strong>{mine.filter(d => d.status === "requested").length}</strong></div><div><span>FOOD REQUESTED</span><strong>{requests.length}</strong></div><div><span>SHARED SUCCESSFULLY</span><strong>{mine.filter(d => d.status === "completed").length}</strong></div></div><div className="dashboard-columns"><section className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">WHAT YOU’VE SHARED</span><h2>Your food listings</h2></div><Link className="text-link" to="/donate">Add new <span>+</span></Link></div>{mine.length ? mine.map(item => <DashboardItem key={item.id} item={item} mine onUpdate={update} />) : <div className="panel-empty"><span>✳</span><p>You haven’t shared food yet.</p><Link to="/donate" className="text-link">Create your first listing →</Link></div>}</section><section className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR PICKUPS</span><h2>Food you requested</h2></div></div>{requests.length ? requests.map(item => <DashboardItem key={item.id} item={item} />) : <div className="panel-empty"><span>⌕</span><p>No food requests yet.</p><Link to="/donations" className="text-link">Find food nearby →</Link></div>}</section></div></section>
}

function DashboardItem({ item, mine, onUpdate }) {
  return <article className="dashboard-item"><div className="dashboard-item-main"><h3>{item.title}</h3><p>{item.quantity} servings · {item.location}</p>{item.requesterName && <small>Requested by {item.requesterName}</small>}</div><div className="dashboard-item-actions"><span className={`status-pill status-${item.status}`}>{item.status}</span>{mine && item.status === "requested" && <button className="button button-small" onClick={() => onUpdate(item.id, "completed")}>Mark picked up</button>}{mine && item.status === "available" && <button className="plain-action" onClick={() => onUpdate(item.id, "cancelled")}>Remove listing</button>}</div></article>
}

function ProfileSettings() {
  const { user, setUser, users, setUsers } = useFoodShare()
  const account = users.find(item => item.id === user.id)
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [updates, setUpdates] = useState(account?.preferences?.updates ?? true)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  function saveProfile(event) {
    event.preventDefault()
    setMessage(""); setError("")
    const normalizedEmail = email.trim().toLowerCase()
    if (name.trim().length < 2) return setError("Please enter a name with at least two characters.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return setError("Please enter a valid email address.")
    if (users.some(item => item.email === normalizedEmail && item.id !== user.id)) return setError("That email address is already connected to another account.")
    setUsers(current => current.map(item => item.id === user.id ? { ...item, name: name.trim(), email: normalizedEmail, preferences: { ...item.preferences, updates } } : item))
    setUser(current => ({ ...current, name: name.trim(), email: normalizedEmail }))
    setMessage("Your profile and preferences have been saved.")
  }
  async function changePassword(event) {
    event.preventDefault()
    setMessage(""); setError("")
    if (newPassword.length < 8) return setError("Your new password must be at least 8 characters.")
    setBusy(true)
    try {
      const oldHash = await hashPassword(currentPassword)
      if (oldHash !== account?.passwordHash) return setError("Your current password doesn’t match.")
      const newHash = await hashPassword(newPassword)
      setUsers(current => current.map(item => item.id === user.id ? { ...item, passwordHash: newHash } : item))
      setCurrentPassword(""); setNewPassword(""); setMessage("Your password has been changed.")
    } catch { setError("Could not update the password. Please try again.") } finally { setBusy(false) }
  }
  return <section className="page-shell page-narrow"><div className="page-heading"><span className="eyebrow">YOUR ACCOUNT</span><h1>Profile & settings.</h1><p>Keep your details up to date and make FoodShare work for you.</p></div>{message && <div className="success-alert" role="status">{message}</div>}{error && <div className="form-alert" role="alert">{error}</div>}<form className="surface-form settings-form" onSubmit={saveProfile}><div className="form-section-title"><span className="section-icon">♙</span><div><h2>Personal details</h2><p>Your details help neighbours know who they’re coordinating with.</p></div></div><label>Display name<input value={name} onChange={event => setName(event.target.value)} required minLength={2} /></label><label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label className="toggle-row"><span><strong>Community updates</strong><small>Let me know about activity on my food listings.</small></span><input type="checkbox" checked={updates} onChange={event => setUpdates(event.target.checked)} /></label><button className="button">Save profile</button></form><form className="surface-form settings-form" onSubmit={changePassword}><div className="form-section-title"><span className="section-icon">⌑</span><div><h2>Change password</h2><p>Choose a password you haven’t used elsewhere.</p></div></div><label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required /></label><label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} required /></label><button className="button button-secondary" disabled={busy}>{busy ? "Saving…" : "Update password"}</button></form><div className="demo-notice"><strong>About this demo account</strong><p>Your profile is saved locally in this browser. This prototype does not connect to a server, so it is for demonstration and not for sensitive account information.</p></div></section>
}

function About() {
  return <section className="page-shell"><div className="about-hero"><span className="eyebrow">WHY FOODSHARE EXISTS</span><h1>Good food should bring<br /><em>people together.</em></h1><p>FoodShare makes it easier for a neighbour with a little extra to find someone who can use it. No fuss, no waste—just people looking out for each other.</p></div><div className="about-cards"><article><span>01</span><h2>Share safely</h2><p>Add honest details about the food, ingredients, servings, and pickup time so people can make a clear choice.</p></article><article><span>02</span><h2>Keep it local</h2><p>Listings are made to help neighbours discover food nearby and arrange a convenient handoff.</p></article><article><span>03</span><h2>Close the loop</h2><p>Recipients request a listing, donors confirm the handoff, and the dashboard keeps everyone in the loop.</p></article></div><div className="about-action"><h2>Ready to pass something on?</h2><p>One small listing can make somebody’s day.</p><Link to="/register" className="button">Join FoodShare <span>↗</span></Link></div></section>
}

function NotFound() {
  return <section className="empty-state page-shell"><span>404</span><h1>This page took a wrong turn.</h1><p>Let’s get you back to the good stuff.</p><Link to="/" className="button">Back home</Link></section>
}

export default function App() {
  return <BrowserRouter><AppProvider><Layout /></AppProvider></BrowserRouter>
}
