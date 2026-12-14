import { Fragment, useState } from 'react'
import { useSubscription } from '../hooks/useSubscription.js'
import { subscribeToMenu, addMenuItem, setItemAvailable, deleteMenuItem } from '../services/vendors.js'

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'description', label: 'Description', type: 'text' },
  { name: 'price', label: 'Price (RM)', type: 'number' },
  { name: 'category', label: 'Category', type: 'text' },
  { name: 'photoUrl', label: 'Photo link (optional)', type: 'url', placeholder: 'https://...' },
]

const EMPTY = { name: '', description: '', price: '', category: '', photoUrl: '' }

function MenuManager({ vendorId }) {
  const { data: menu } = useSubscription(subscribeToMenu, [vendorId], [])
  const [values, setValues] = useState(EMPTY)
  const [error, setError] = useState('')
  const handleChange = (e) => setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  async function handleAdd(e) {
    e.preventDefault()
    const price = Number(values.price)
    if (!values.name.trim() || !(price > 0)) return setError('Name and a price above 0 are required.')
    setError('')
    try { await addMenuItem(vendorId, { ...values, name: values.name.trim(), price }); setValues(EMPTY) }
    catch (err) { setError(err.message) }
  }

  return (
    <div className="dash-grid">
      <div className="card">
        <h3>Menu</h3>
        {menu.length === 0 && <p className="muted">No items yet. Add one on the right.</p>}
        <ul className="cart-list">
          {menu.map((item) => (
            <li key={item.id} className="cart-line">
              <div>
                <p className="cart-name">{item.name}</p>
                <p className="muted">RM {Number(item.price).toFixed(2)}</p>
              </div>
              <label className="dash-toggle"><input type="checkbox" checked={item.available}
                onChange={(e) => setItemAvailable(vendorId, item.id, e.target.checked)} /> Available</label>
              <button type="button" className="link danger" onClick={() => deleteMenuItem(vendorId, item.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </div>
      <form className="card form" onSubmit={handleAdd}>
        <h3>Add an item</h3>
        {FIELDS.map(({ name, label, type, placeholder }) => (
          <Fragment key={name}>
            <label htmlFor={`item-${name}`}>{label}</label>
            <input id={`item-${name}`} name={name} type={type} placeholder={placeholder}
              step={type === 'number' ? '0.01' : undefined} min={type === 'number' ? '0' : undefined}
              value={values[name]} onChange={handleChange} />
          </Fragment>
        ))}
        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="btn">Add item</button>
      </form>
    </div>
  )
}

export default MenuManager
