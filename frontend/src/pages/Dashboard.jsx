
import { useEffect, useState } from 'react'
import {
  Package,
  Boxes,
  AlertTriangle,
  DollarSign,
  RefreshCw,
  TrendingUp,
  Activity,
  ShieldCheck,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'

import api from '../services/api'

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  async function fetchDashboard(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      setError('')

      const response = await api.get('/inventory/summary', {
        params: { threshold: 20 },
      })

      setSummary(response.data)
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Your session has expired. Please log in again.')
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view this dashboard.')
      } else {
        setError('Unable to load inventory data. Please check your connection.')
      }
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  const stats = summary
    ? [
        {
          title: 'Total Products',
          value: summary.total_products.toLocaleString(),
          subtitle: 'Products in your catalogue',
          icon: Package,
          color: 'blue',
        },
        {
          title: 'Total Stock Units',
          value: summary.total_units.toLocaleString(),
          subtitle: 'Units currently available',
          icon: Boxes,
          color: 'purple',
        },
        {
          title: 'Low Stock Products',
          value: summary.low_stock_products.toLocaleString(),
          subtitle: 'Products need attention',
          icon: AlertTriangle,
          color: 'orange',
        },
        {
          title: 'Inventory Value',
          value: Number(summary.inventory_value).toLocaleString(),
          subtitle: 'Current inventory valuation',
          icon: DollarSign,
          color: 'green',
        },
      ]
    : []

  const chartData = summary
    ? [
        {
          name: 'Low Stock',
          products: summary.low_stock_products,
        },
        {
          name: 'Out of Stock',
          products: summary.out_of_stock_products,
        },
      ]
    : []

  return (
    <div className="dashboard">
      <section className="dashboard-welcome">
        <div>
          <div className="welcome-label">
            <Activity size={15} />
            INVENTORY OVERVIEW
          </div>

          <h1>Dashboard</h1>

          <p>
            Welcome to StockPilot. Here's your inventory overview
            at a glance.
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={() => fetchDashboard(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'refresh-spinning' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </section>

      {loading && (
        <div className="dashboard-message dashboard-loading">
          <RefreshCw size={18} className="refresh-spinning" />
          Loading your inventory overview...
        </div>
      )}

      {error && (
        <div className="dashboard-message dashboard-error">
          <AlertTriangle size={18} />
          {error}
          <button onClick={() => fetchDashboard()}>
            Try again
          </button>
        </div>
      )}

      {summary && (
        <>
          <section className="stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <article className="stat-card" key={stat.title}>
                  <div className="stat-card-top">
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={22} />
                    </div>

                    <span className="stat-live">
                      <span />
                      LIVE
                    </span>
                  </div>

                  <p className="stat-title">{stat.title}</p>

                  <h2 className="stat-value">{stat.value}</h2>

                  <p className="stat-subtitle">{stat.subtitle}</p>
                </article>
              )
            })}
          </section>

          <section className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel-heading">
                <div>
                  <div className="panel-title-row">
                    <div className="panel-heading-icon">
                      <TrendingUp size={18} />
                    </div>
                    <h3>Stock Alerts Overview</h3>
                  </div>

                  <p>Products that require inventory attention</p>
                </div>

                <span className="panel-tag">CURRENT STATUS</span>
              </div>

              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 12, right: 12, left: -18, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />

                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8290a3', fontSize: 12 }}
                    />

                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8290a3', fontSize: 11 }}
                    />

                    <Tooltip
                      cursor={{ fill: '#f5f8ff' }}
                      contentStyle={{
                        border: '1px solid #e7ebf1',
                        borderRadius: '10px',
                        boxShadow: '0 8px 25px rgba(30, 50, 90, 0.08)',
                      }}
                    />

                    <Bar
                      dataKey="products"
                      name="Products"
                      fill="#3478ed"
                      radius={[7, 7, 0, 0]}
                      barSize={55}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-footer">
                <span>
                  <span className="chart-dot" />
                  Stock alert count
                </span>
                <span>Based on current database values</span>
              </div>
            </article>

            <article className="panel inventory-panel">
              <div className="panel-heading">
                <div>
                  <div className="panel-title-row">
                    <div className="panel-heading-icon health-icon">
                      <ShieldCheck size={18} />
                    </div>
                    <h3>Inventory Health</h3>
                  </div>

                  <p>Current inventory condition</p>
                </div>
              </div>

              <div className="health-summary">
                <div>
                  <span>Total Products</span>
                  <strong>{summary.total_products}</strong>
                </div>

                <div>
                  <span>Total Stock Units</span>
                  <strong>{summary.total_units}</strong>
                </div>
              </div>

              <div className="health-divider" />

              <div className="health-status-list">
                <div className="health-status-item">
                  <span className="health-indicator orange-indicator" />
                  <span>Low Stock Products</span>
                  <strong>{summary.low_stock_products}</strong>
                </div>

                <div className="health-status-item">
                  <span className="health-indicator red-indicator" />
                  <span>Out of Stock Products</span>
                  <strong>{summary.out_of_stock_products}</strong>
                </div>

                <div className="health-status-item">
                  <span className="health-indicator blue-indicator" />
                  <span>Alert Threshold</span>
                  <strong>{summary.low_stock_threshold} units</strong>
                </div>
              </div>

              <div className="health-note">
                <AlertTriangle size={18} />
                <span>
                  {summary.low_stock_products > 0 ||
                  summary.out_of_stock_products > 0
                    ? 'Review your stock alerts to prevent inventory shortages.'
                    : 'Your inventory currently has no reported stock alerts.'}
                </span>
              </div>
            </article>
          </section>

          <section className="dashboard-bottom-banner">
            <div className="banner-icon">
              <Boxes size={22} />
            </div>

            <div>
              <h3>Your inventory, under control.</h3>
              <p>
                Monitor your products and stock levels from one place
                with StockPilot.
              </p>
            </div>

            <span className="banner-status">
              <span />
              Database connected
            </span>
          </section>
        </>
      )}
    </div>
  )
}
