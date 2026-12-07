import { useState } from "react";
import { useNavigate } from "react-router";
import CartItem from "../components/CartItem.jsx";
import CheckoutForm from "../components/CheckoutForm.jsx";
import { useCart } from "../hooks/useCart.js";
import { useAuth } from "../hooks/useAuth.js";
import { placeOrders } from "../services/orders.js";
import { withNote } from "../features.js";

function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, total, changeQty, removeFromCart, updateNote, clearCart } = useCart();
  const [error, setError] = useState("");

  async function handlePlaceOrder(details) {
    setError("");
    try {
      // Feature #7: each note is trimmed and saved with its cart line
      await placeOrders(user, cart.map((line) => withNote(line, line.note)), details);
      clearCart();
      navigate("/orders");
    } catch (err) {
      setError(`Could not place the order: ${err.message}`);
    }
  }

  if (cart.length === 0) {
    return (
      <p className="muted">
        Your cart is empty. Pick something from a menu first.
      </p>
    );
  }

  return (
    <div className="cart-layout">
      <div className="card">
        <ul className="cart-list">
          {cart.map((line) => (
            <CartItem
              key={line.item.id}
              line={line}
              note={line.note ?? ""}
              isAuthenticated={Boolean(user)}
              onChangeQty={changeQty}
              onRemove={removeFromCart}
              onUpdateNote={updateNote}
            />
          ))}
        </ul>

        <p className="cart-total">
          Total: RM {total.toFixed(2)}
        </p>
      </div>

      <div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <CheckoutForm
          defaultName={user?.displayName ?? ""}
          onPlaceOrder={handlePlaceOrder}
        />
      </div>
    </div>
  );
}

export default CartPage;
