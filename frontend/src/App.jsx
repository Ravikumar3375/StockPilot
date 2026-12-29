import { useEffect, useState } from 'react'
import { Bell, Search, ChevronDown, LogOut, UserRound } from 'lucide-react'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Categories from './pages/Categories'
import Suppliers from './pages/Suppliers'
import Inventory from './pages/Inventory'
import PurchaseOrders from './pages/PurchaseOrders'
import SalesOrders from './pages/SalesOrders'
import Customers from './pages/Customers'
import UserManagement from './pages/UserManagement'
import ContactSupport from './pages/ContactSupport'
import Login from './pages/Login'
import api from './services/api'
import './App.css'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem('stockpilot_token')))
  const [currentUser, setCurrentUser] = useState(null)
  const [activePage, setActivePage] = useState('Dashboard')
  const [profileOpen, setProfileOpen] = useState(false)
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem('stockpilot_token')))

  useEffect(() => {
    if (!isAuthenticated) { setCurrentUser(null); setAuthLoading(false); return }
    let mounted = true
    api.get('/auth/me').then(({ data }) => { if (mounted) setCurrentUser(data) }).catch(() => {
      localStorage.removeItem('stockpilot_token')
      if (mounted) { setIsAuthenticated(false); setCurrentUser(null) }
    }).finally(() => { if (mounted) setAuthLoading(false) })
    return () => { mounted = false }
  }, [isAuthenticated])

  function logout() {
    localStorage.removeItem('stockpilot_token')
    setIsAuthenticated(false); setCurrentUser(null); setActivePage('Dashboard'); setProfileOpen(false)
  }
  if (!isAuthenticated) return <Login onLogin={() => { setAuthLoading(true); setIsAuthenticated(true) }} />
  if (authLoading) return <div className="app-auth-loading">Loading your StockPilot workspace...</div>

  const pageProps = { currentUser }
  const pages = {
    Dashboard: <Dashboard />,
    Products: <Products />,
    Categories: <Categories {...pageProps} />,
    Suppliers: <Suppliers {...pageProps} />,
    Inventory: <Inventory {...pageProps} />,
    'Purchase Orders': <PurchaseOrders {...pageProps} />,
    'Sales Orders': <SalesOrders {...pageProps} />,
    Customers: <Customers {...pageProps} />,
    'User Management': <UserManagement {...pageProps} />,
    'Contact Support': <ContactSupport currentUser={currentUser} />,
  }
  const name = currentUser?.name || 'StockPilot User'
  return <div className="app-layout">
    <Sidebar activePage={activePage} setActivePage={setActivePage} userRole={currentUser?.role} />
    <main className="main-content">
      <header className="topbar">
        <div className="search-box"><Search size={18}/><input placeholder="Search products, orders, customers..." aria-label="Search" /></div>
        <div className="topbar-right">
          <button className="notification-button" aria-label="Notifications" title="Notifications"><Bell size={19}/></button>
          <div className="profile-container">
            <button className="profile" onClick={() => setProfileOpen(v => !v)} aria-expanded={profileOpen}>
              <div className="avatar">{name.charAt(0).toUpperCase()}</div><div className="profile-info"><strong>{name}</strong><span>{currentUser?.role || 'User'}</span></div><ChevronDown size={16} className={profileOpen ? 'profile-chevron open' : 'profile-chevron'}/>
            </button>
            {profileOpen && <div className="profile-dropdown"><div className="profile-dropdown-heading"><UserRound size={17}/><div><strong>{name}</strong><span>{currentUser?.email}</span></div></div><button className="profile-logout" onClick={logout}><LogOut size={16}/> Sign out</button></div>}
          </div>
          <button className="logout-button" onClick={logout}>Logout</button>
        </div>
      </header>
      <div className="app-page-content">{pages[activePage] || <div className="coming-soon"><h1>{activePage}</h1><p>Page not found.</p></div>}</div>
      <footer className="footer"><span>© {new Date().getFullYear()} StockPilot</span><span>Inventory &amp; Order Management System</span></footer>
    </main>
  </div>
}
