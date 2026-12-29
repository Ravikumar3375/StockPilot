
import { useEffect, useMemo, useState } from 'react'
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  AlertTriangle,
  Boxes,
  DollarSign,
  Eye,
} from 'lucide-react'

import api from '../services/api'

const LOW_STOCK_THRESHOLD = 20

const emptyForm = {
  name: '',
  sku: '',
  description: '',
  price: '',
  quantity: '',
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const isAdmin = user?.role === 'ADMIN'

  async function fetchProducts() {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/products/')
      setProducts(response.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load products. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function fetchUser() {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
    } catch (err) {
      console.error('Unable to load user information:', err)
    }
  }

  useEffect(() => {
    fetchProducts()
    fetchUser()
  }, [])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return products

    return products.filter((product) =>
      [product.name, product.sku, product.description || '']
        .some((value) => value.toLowerCase().includes(query))
    )
  }, [products, search])

  const totalValue = products.reduce(
    (total, product) =>
      total + Number(product.price) * product.quantity,
    0
  )

  const lowStockCount = products.filter(
    (product) =>
      product.quantity > 0 &&
      product.quantity <= LOW_STOCK_THRESHOLD
  ).length

  const outOfStockCount = products.filter(
    (product) => product.quantity === 0
  ).length

  function getStockStatus(quantity) {
    if (quantity === 0) {
      return { label: 'Out of Stock', className: 'out' }
    }

    if (quantity <= LOW_STOCK_THRESHOLD) {
      return { label: 'Low Stock', className: 'low' }
    }

    return { label: 'In Stock', className: 'in' }
  }

  function openAddModal() {
    setEditingProduct(null)
    setForm(emptyForm)
    setFormError('')
    setShowModal(true)
  }

  function openEditModal(product) {
    setEditingProduct(product)

    setForm({
      name: product.name,
      sku: product.sku,
      description: product.description || '',
      price: String(product.price),
      quantity: String(product.quantity),
    })

    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    if (saving) return

    setShowModal(false)
    setEditingProduct(null)
    setForm(emptyForm)
    setFormError('')
  }

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const price = Number(form.price)
    const quantity = Number(form.quantity)

    if (!form.name.trim() || !form.sku.trim()) {
      setFormError('Product name and SKU are required.')
      return
    }

    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Price must be greater than zero.')
      return
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      setFormError('Quantity must be a whole number of zero or more.')
      return
    }

    const productData = {
      name: form.name.trim(),
      price,
      quantity,
      description: form.description.trim() || null,
    }

    try {
      setSaving(true)

      if (editingProduct) {
        await api.patch(
          `/products/${editingProduct.id}`,
          productData
        )
      } else {
        await api.post('/products/', {
          ...productData,
          sku: form.sku.trim(),
        })
      }

      setShowModal(false)
      setEditingProduct(null)
      setForm(emptyForm)

      await fetchProducts()
    } catch (err) {
      setFormError(
        err.response?.data?.detail ||
        'Unable to save product. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    )

    if (!confirmed) return

    try {
      await api.delete(`/products/${product.id}`)
      await fetchProducts()
    } catch (err) {
      window.alert(
        err.response?.data?.detail ||
        'Unable to delete this product.'
      )
    }
  }

  return (
    <div className="products-page">

      {/* PAGE HEADER */}

      <section className="products-heading">
        <div>
          <div className="products-eyebrow">
            <Package size={15} />
            INVENTORY MANAGEMENT
          </div>

          <h1>Products</h1>

          <p>
            Manage your product catalogue and monitor stock levels.
          </p>
        </div>

        <div className="products-heading-actions">
          <button
            className="products-refresh"
            onClick={fetchProducts}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {isAdmin && (
            <button
              className="products-add-button"
              onClick={openAddModal}
            >
              <Plus size={17} />
              Add Product
            </button>
          )}
        </div>
      </section>

      {/* SUMMARY CARDS */}

      <section className="products-summary">

        <article className="product-summary-card">
          <div className="product-summary-icon blue">
            <Package size={21} />
          </div>

          <div>
            <span>Total Products</span>
            <strong>{products.length}</strong>
          </div>
        </article>

        <article className="product-summary-card">
          <div className="product-summary-icon green">
            <Boxes size={21} />
          </div>

          <div>
            <span>Total Stock Units</span>
            <strong>
              {products.reduce(
                (total, product) => total + product.quantity,
                0
              )}
            </strong>
          </div>
        </article>

        <article className="product-summary-card">
          <div className="product-summary-icon orange">
            <AlertTriangle size={21} />
          </div>

          <div>
            <span>Low Stock Products</span>
            <strong>{lowStockCount}</strong>
          </div>
        </article>

        <article className="product-summary-card">
          <div className="product-summary-icon purple">
            <DollarSign size={21} />
          </div>

          <div>
            <span>Inventory Value</span>
            <strong>{totalValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}</strong>
          </div>
        </article>

      </section>

      {/* PRODUCT TABLE */}

      <section className="products-table-panel">

        <div className="products-table-heading">
          <div>
            <h2>Product Catalogue</h2>
            <p>
              {filteredProducts.length} products found
            </p>
          </div>

          <div className="products-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="products-error">
            <AlertTriangle size={17} />
            {error}
            <button onClick={fetchProducts}>Retry</button>
          </div>
        )}

        {loading ? (
          <div className="products-empty">
            <RefreshCw size={24} className="refresh-spinning" />
            <p>Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="products-empty">
            <Package size={35} />
            <h3>No products found</h3>
            <p>
              {search
                ? 'Try another search term.'
                : 'Your product catalogue is currently empty.'}
            </p>
          </div>
        ) : (
          <div className="products-table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>SKU</th>
                  <th>PRICE</th>
                  <th>QUANTITY</th>
                  <th>STATUS</th>
                  {isAdmin && <th>ACTIONS</th>}
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const stock = getStockStatus(product.quantity)

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          <div className="product-table-icon">
                            <Package size={19} />
                          </div>

                          <div>
                            <strong>{product.name}</strong>
                            <span>
                              {product.description || 'No description'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="product-sku">
                          {product.sku}
                        </span>
                      </td>

                      <td className="product-price">
                        {Number(product.price).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      <td>
                        <strong className="product-quantity">
                          {product.quantity}
                        </strong>
                      </td>

                      <td>
                        <span className={`product-status ${stock.className}`}>
                          <span />
                          {stock.label}
                        </span>
                      </td>

                      {isAdmin && (
                        <td>
                          <div className="product-actions">
                            <button
                              title="Edit product"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => openEditModal(product)}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="delete-action"
                              title="Delete product"
                              aria-label={`Delete ${product.name}`}
                              onClick={() => handleDelete(product)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {/* PRODUCT FORM MODAL */}

      {showModal && (
        <div
          className="product-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
          >
            <div className="product-modal-header">
              <div>
                <h2 id="product-modal-title">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>

                <p>
                  {editingProduct
                    ? 'Update your product information.'
                    : 'Enter the details to add a product.'}
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="product-form-grid">

                <label className="product-form-field">
                  Product Name *

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter product name"
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </label>

                <label className="product-form-field">
                  SKU *

                  <input
                    name="sku"
                    value={form.sku}
                    onChange={handleChange}
                    placeholder="Enter unique SKU"
                    minLength={2}
                    maxLength={50}
                    required
                    disabled={Boolean(editingProduct)}
                  />

                  {editingProduct && (
                    <small>SKU cannot be changed here.</small>
                  )}
                </label>

                <label className="product-form-field">
                  Price *

                  <input
                    name="price"
                    type="number"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>

                <label className="product-form-field">
                  Quantity *

                  <input
                    name="quantity"
                    type="number"
                    value={form.quantity}
                    onChange={handleChange}
                    placeholder="0"
                    min="0"
                    step="1"
                    required
                  />
                </label>

                <label className="product-form-field full-width">
                  Description

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Enter product description..."
                    maxLength={500}
                    rows={4}
                  />
                </label>

              </div>

              {formError && (
                <div className="product-form-error">
                  <AlertTriangle size={16} />
                  {formError}
                </div>
              )}

              <div className="product-modal-actions">
                <button
                  type="button"
                  className="product-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="products-add-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Create Product'}
                </button>
              </div>

            </form>
          </section>
        </div>
      )}

    </div>
  )
}
