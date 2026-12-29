
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  Users,
  Warehouse,
  ShoppingCart,
  Receipt,
  ShieldCheck,
  Boxes,
  Headset,
} from 'lucide-react'

const menuItems = [
  {
    section: 'OVERVIEW',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    section: 'INVENTORY',
    items: [
      { name: 'Products', icon: Package },
      { name: 'Categories', icon: Tags },
      { name: 'Suppliers', icon: Truck },
      { name: 'Inventory', icon: Warehouse },
    ],
  },
  {
    section: 'ORDERS & SALES',
    items: [
      { name: 'Purchase Orders', icon: ShoppingCart },
      { name: 'Sales Orders', icon: Receipt },
      { name: 'Customers', icon: Users },
    ],
  },
  {
    section: 'ADMINISTRATION',
    items: [
      { name: 'User Management', icon: ShieldCheck, adminOnly: true },
    ],
  },
]

export default function Sidebar({ activePage, setActivePage, userRole }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Boxes size={23} />
        </div>
        <div>
          <h2>StockPilot</h2>
          <span>INVENTORY MANAGEMENT</span>
        </div>
      </div>

      <nav className="sidebar-navigation">
        {menuItems.map((group) => (
          <div className="nav-group" key={group.section}>
            <p className="nav-section-title">{group.section}</p>

            {group.items.filter((item) => !item.adminOnly || userRole === 'ADMIN').map((item) => {
              const Icon = item.icon
              const isActive = activePage === item.name

              return (
                <button
                  key={item.name}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActivePage(item.name)}
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{item.name}</span>
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button
          type="button"
          className={`sidebar-help ${activePage === 'Contact Support' ? 'active' : ''}`}
          onClick={() => setActivePage('Contact Support')}
          aria-current={activePage === 'Contact Support' ? 'page' : undefined}
        >
          <div className="help-icon"><Headset size={18} /></div>
          <div>
            <strong>Need help?</strong>
            <span>Contact support</span>
          </div>
        </button>
        <p>StockPilot v1.0</p>
      </div>
    </aside>
  )
}
