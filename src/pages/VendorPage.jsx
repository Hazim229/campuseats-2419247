import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { useVendor } from '../hooks/useVendor.js'
import { useCart } from '../hooks/useCart.js'
import MenuList from '../components/MenuList.jsx'
import { Loading, ErrorMessage } from '../components/Status.jsx'

function VendorPage() {
  const { id } = useParams()
  const { vendor, menu, loading, error } = useVendor(id)
  const { addToCart } = useCart()

  // Each cart line must know its vendor, so orders can be split per vendor.
  // useMemo: the same item objects until the menu changes, so memo(MenuItemCard) can skip cards.
  const items = useMemo(
    () => (vendor ? menu.map((item) => ({ ...item, vendorName: vendor.name, vendorOwnerUid: vendor.ownerUid ?? null })) : []),
    [menu, vendor],
  )

  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />
  if (!vendor) return <p>Vendor not found. <Link to="/">Back to vendors</Link></p>

  return (
    <section>
      <p><Link to="/">← All vendors</Link></p>
      <h2 className="section-title">{vendor.name}</h2>
      <p className="muted">{vendor.location} · {vendor.openHours}</p>
      <MenuList items={items} onAdd={addToCart} />
    </section>
  )
}

export default VendorPage
