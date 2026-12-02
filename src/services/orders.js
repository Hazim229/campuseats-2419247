import {
  collection, doc, onSnapshot, query, where, serverTimestamp, writeBatch,
  updateDoc, deleteDoc,
} from 'firebase/firestore'
import { db } from '../firebase.js'

// One order per vendor in the cart, all in a single batch.
export async function placeOrders(user, cart, details) {
  // Cart lines saved before Week 6 have no vendorId; Firestore rejects undefined fields
  if (cart.some((line) => !line.item.vendorId || !('vendorOwnerUid' in line.item))) {
    throw new Error('Your cart has items from the old menu. Remove them and add them again.')
  }
  const byVendor = new Map()
  for (const line of cart) {
    const lines = byVendor.get(line.item.vendorId) ?? []
    byVendor.set(line.item.vendorId, [...lines, line])
  }
  const batch = writeBatch(db)
  for (const [vendorId, lines] of byVendor) {
    const ref = doc(collection(db, 'orders')) // new document, auto id
    batch.set(ref, {
      studentUid: user.uid,
      studentName: details.name,
      mahallah: details.mahallah,
      pickupTime: details.pickupTime,
      vendorId,
      vendorName: lines[0].item.vendorName,
      vendorOwnerUid: lines[0].item.vendorOwnerUid ?? null,
      // Personal feature (#7): each line keeps its note inside the order
      items: lines.map(({ item, qty, note }) => ({
        itemId: item.id,
        name: item.name,
        price: item.price,
        qty,
        note: note ?? '',
      })),
      total: lines.reduce((sum, { item, qty }) => sum + item.price * qty, 0),
      status: 'Received',
      createdAt: serverTimestamp(),
    })
  }
  await batch.commit()
}

export function subscribeToMyOrders(uid, onData, onError) {
  const q = query(collection(db, 'orders'), where('studentUid', '==', uid))
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      // newest first; sorted here because where() + orderBy() on another field needs an index
      orders.sort((a, b) => (b.createdAt?.toMillis?.() ?? Date.now()) - (a.createdAt?.toMillis?.() ?? Date.now()))
      onData(orders)
    },
    onError,
  )
}

// Update: change ONE field. The other fields of the order stay as they are.
export function changePickupTime(orderId, pickupTime) {
  return updateDoc(doc(db, 'orders', orderId), { pickupTime })
}

// Delete: remove the whole document.
export function cancelOrder(orderId) {
  return deleteDoc(doc(db, 'orders', orderId))
}

export const STATUSES = ['Received', 'Preparing', 'Ready', 'Collected']

// Vendor dashboard: every order for the shops this vendor owns
export function subscribeToVendorOrders(ownerUid, onData, onError) {
  const q = query(collection(db, 'orders'), where('vendorOwnerUid', '==', ownerUid))
  return onSnapshot(q, (s) => onData(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}

export const updateOrderStatus = (orderId, status) => updateDoc(doc(db, 'orders', orderId), { status })
