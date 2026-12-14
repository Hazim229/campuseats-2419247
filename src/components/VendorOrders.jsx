import { useSubscription } from '../hooks/useSubscription.js'
import { subscribeToVendorOrders, updateOrderStatus, STATUSES } from '../services/orders.js'

function VendorOrders({ ownerUid }) {
  const { data: orders } = useSubscription(subscribeToVendorOrders, [ownerUid], [])
  const active = orders.filter((o) => o.status !== 'Collected')
  return (
    <div className="card">
      <h3>Incoming orders ({active.length})</h3>
      {active.length === 0 && <p className="muted">No orders right now.</p>}
      <ul className="cart-list">
        {active.map((order) => {
          const next = STATUSES[STATUSES.indexOf(order.status) + 1]
          return (
            <li key={order.id} className="cart-line">
              <div>
                <p className="cart-name">{order.studentName} · {order.pickupTime}</p>
                {/* Personal feature (#7): the vendor sees each line's note */}
                <ul className="order-items">
                  {order.items.map((i) => (
                    <li key={i.itemId} className="muted">
                      {i.qty}× {i.name}
                      {i.note && <span className="order-note"> — Note: {i.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="tag">{order.status}</p>
              {next && <button className="btn btn-small" onClick={() => updateOrderStatus(order.id, next)}>Mark {next}</button>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default VendorOrders
