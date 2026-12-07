import { useCallback, useMemo } from "react";
import { CartContext } from "./cart-context.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { useAuth } from "../hooks/useAuth.js";

export function CartProvider({ children }) {
  const { user } = useAuth();

  // The cart stays in localStorage. Placed orders live in Firestore (Week 6).
  const [cart, setCart] = useLocalStorage("campuseats-cart", []);

  // Save notes separately for each authenticated user
  const notesKey = user
    ? `campuseats-notes-${user.uid}`
    : "campuseats-notes-guest";

  const [notes, setNotes] = useLocalStorage(
    notesKey,
    {},
    Boolean(user)
  );

  // useCallback: the SAME function every render, so memo(MenuItemCard) can skip work.
  const addToCart = useCallback((item) => {
    setCart((prev) => {
      const existing = prev.find((line) => line.item.id === item.id);
      if (existing) {
        return prev.map((line) =>
          line.item.id === item.id ? { ...line, qty: line.qty + 1 } : line
        );
      }
      return [{ item, qty: 1, note: "" }, ...prev];
    });
  }, [setCart]);

  const changeQty = useCallback((itemId, delta) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.item.id === itemId ? { ...line, qty: line.qty + delta } : line
        )
        .filter((line) => line.qty > 0)
    );
  }, [setCart]);

  const removeFromCart = useCallback((itemId) => {
    setCart((prev) => prev.filter((line) => line.item.id !== itemId));

    if (user) {
      setNotes((prev) => {
        const updated = { ...prev };
        delete updated[itemId];
        return updated;
      });
    }
  }, [setCart, setNotes, user]);

  const updateNote = useCallback((itemId, note) => {
    if (!user) return;

    // Save the note using the user's UID-specific key
    setNotes((prev) => ({ ...prev, [itemId]: note }));

    // Keep the note inside its cart line
    setCart((prev) =>
      prev.map((line) => (line.item.id === itemId ? { ...line, note } : line))
    );
  }, [setCart, setNotes, user]);

  // Called after the order is saved to Firestore
  const clearCart = useCallback(() => {
    setCart([]);

    // Clear the current user's notes after checkout
    if (user) {
      setNotes({});
    }
  }, [setCart, setNotes, user]);

  // useMemo: a new value object only when the cart, notes or user change.
  const value = useMemo(() => {
    // Show only the current user's notes
    const cartWithUserNotes = cart.map((line) => ({
      ...line,
      note: user ? notes[line.item.id] ?? "" : "",
    }));
    const count = cart.reduce((sum, line) => sum + line.qty, 0);
    const total = cart.reduce((sum, line) => sum + line.item.price * line.qty, 0);

    return {
      cart: cartWithUserNotes,
      count,
      total,
      addToCart,
      changeQty,
      removeFromCart,
      updateNote,
      clearCart,
    };
  }, [cart, notes, user, addToCart, changeQty, removeFromCart, updateNote, clearCart]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}
