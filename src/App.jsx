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
