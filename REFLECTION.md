# Week 1 reflection

Answer each question in 1–3 sentences, in your own words.

1. What is the difference between building a UI imperatively (plain DOM code) and declaratively (React)?
plain DOM code: guide the computer step-bystep on how to modify the page
React: tells react directly on how the page should looks like

3. Why must a component name start with a capital letter?
   thats how it was designed, and lower case is used for element like <button> instead

4. What does a fragment <>...</> do, and why not just use a <div>?
   group element together, cuz <div> will be added to actual page...might effect the codes

5. Name one benefit of splitting the UI into small components.
 Making it easier to iterate

# Week 6 reflection

1. What happens from the moment I click Place order until the new order appears on my Orders page?
First, `handleSubmit` in `CheckoutForm` runs `validate()`. If the form is fine, it calls `onPlaceOrder`, which is `handlePlaceOrder` in `CartPage`. That function runs `await placeOrders(user, cart, details)` from `services/orders.js`. Inside `placeOrders`, my cart gets grouped by `vendorId`, and `writeBatch` adds one order per shop with `batch.set()`. Every order starts as `status: 'Received'` with `createdAt: serverTimestamp()`, and `batch.commit()` saves them together. After that, `CartPage` calls `clearCart()` and `navigate('/orders')`. The Orders page uses `useMyOrders`, which calls `subscribeToMyOrders`. That has an `onSnapshot` listener, so the new orders just appear. I don't call `setOrders` myself because the listener already sends every Firestore change to the page, even a status change I make in the console.

2. Why is `orders` a top-level collection, and why does each order copy `vendorName` and each item's name and price instead of storing only IDs?
With `orders` at the top level, one query (`where('studentUid', '==', uid)`) gets all my orders from every vendor. If orders were inside each vendor, I would need a separate query for each shop. The order copies `vendorName` and each item's name and price so it remembers what I bought at that moment. If the shop changes a price later, my old order should still show what I paid. I saw this in my test: my Nasi Ayam Gepuk order kept price 9 after the menu went back to 8. Firestore has no joins either, so storing only IDs would mean extra reads every time the Orders page loads.

3. My personal feature (7: Order notes per item): which Firestore path and fields hold its data, and which line of my code reads it?
The note lives in the order document at `orders/{orderId}`, inside the `items` array, as the `note` field of each item (`items[].note`). It gets written in `services/orders.js` when the order is placed, with `note: note ?? ''`. That way an item without a note gets an empty string instead of `undefined`. The note itself comes from the cart line, where `CartProvider` keeps each signed-in user's notes. On the Orders page, this line in `src/pages/OrdersPage.jsx` reads it:
`{i.note && <span className="order-note"> — Note: {i.note}</span>}`
Since the page uses `onSnapshot`, changing a note in the Firestore console updates the page without a refresh.

## Bug log (M2 section 4.3)

**Bug: Cart page crashed when the cart had items.**
- What happened: after adding per-user order notes, the Cart page broke as soon as an item was in the cart. The empty-cart message still showed, so the crash only appeared once something was added.
- Cause: `CartPage` read `notes` from `useCart()`, but `CartProvider` never included `notes` in its context value. So `notes` was `undefined`, and `notes[line.item.id]` threw "Cannot read properties of undefined".
- Fix: I read each note from the cart line instead, with `note={line.note ?? ""}`, because `CartProvider` already attaches the signed-in user's note to every line.

# Week 7 reflection

1. One rule from my firestore.rules, explained line by line.
I picked the rule that lets a student change their own order:
```
allow update: if signedIn()
  && resource.data.studentUid == request.auth.uid
  && resource.data.status == 'Received'
  && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['pickupTime']);
```
First, `signedIn()` checks that `request.auth` isn't null, so a guest fails straight away. The second line compares `resource.data.studentUid` (the order as it is now) with the uid of whoever is asking, so only the student who placed the order gets past it. Then `status == 'Received'` means they can only change it before the shop starts cooking. As soon as the vendor marks it Preparing, this line fails and the update is denied. The last line uses `diff()` to see which fields the request changes, and `hasOnly(['pickupTime'])` lets the pickup time through and nothing else. This line is also what protects my personal feature: a student can't touch `items`, so they can't edit their notes after ordering. The vendor has its own separate `allow update`, which only lets them change `status`.

2. Who can read and who can write `users`, `vendors`, `menu` and `orders`, according to my rules?
- `users`: each user can read their own profile, and the admin can read everyone's. A user can only create their profile with role `student`, and can only update it if the role stays the same. Changing a role or deleting a user is admin only.
- `vendors`: anyone can read an approved shop. Before approval, only the admin and the shop's owner can see it. A signed-in user can only create a shop for themselves, with `approved: false`. The owner can edit their shop but can't change `approved` or `ownerUid`. The admin can do everything, and is the only one who can delete.
- `menu`: anyone can read a menu, even logged out. Adding, editing or deleting items is only for the shop's owner (`vendorOwner(vendorId)`) or the admin.
- `orders`: an order can only be read by the student who placed it, the shop owner (`vendorOwnerUid`) or the admin. A student can only create an order for themselves, with status `Received` and the real owner of the shop. The vendor can only change `status`. The student can only change `pickupTime` or cancel, and only while the order is still Received.

3. Why is hiding the vendor buttons in React not enough to stop a student changing a menu price? What actually stops it?
Hiding the buttons and using `RoleRoute` only change what the page shows. Every browser downloads the app's JavaScript and my Firebase config, so anyone can open F12 and call `updateDoc` on a menu item without going through my pages. React can't block that, because that code is running on the student's own computer. The real protection is `firestore.rules`. Google checks every read and write against them on its server, before anything reaches the database. For menu items, a write only goes through if the user is the admin or `vendorOwner(vendorId) == request.auth.uid`. I tried this in the Rules Playground: a student changing my Nasi Ayam Gepuk price was denied.
