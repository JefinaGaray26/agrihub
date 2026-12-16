import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import {
  addLine,
  cartStorageKey,
  parseStoredCart,
  removeLine,
  serializeCart,
  setLineQuantity,
  updateSnapshots,
} from '../lib/cart.js';
import { CartContext } from './CartContext.js';

// Reading and writing the browser's localStorage can fail (private mode, full disk). The cart then
// still works in memory for this visit.
function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, text) {
  try {
    window.localStorage.setItem(key, text);
  } catch {
    // Nothing to do: the cart stays in memory.
  }
}

// A layout route: it wraps the logged-in pages so the menu and the customer pages share one cart.
// Only customers get a cart. For other roles the cart is empty and cannot be changed.
export default function CartProvider() {
  const { profile } = useAuth();
  const storageKey = profile && profile.role === 'customer' ? cartStorageKey(profile.id) : null;
  // The key makes a new user (or a role change) start with a fresh store.
  return (
    <CartStore key={storageKey || 'no-cart'} storageKey={storageKey}>
      <Outlet />
    </CartStore>
  );
}

function CartStore({ storageKey, children }) {
  const [lines, setLines] = useState(() => (storageKey ? parseStoredCart(readStorage(storageKey)) : []));
  // The newest cart, so two quick actions in a row never use an out-of-date cart.
  const linesRef = useRef(lines);

  const commit = useCallback((next) => {
    linesRef.current = next;
    setLines(next);
  }, []);

  // Save after every change.
  useEffect(() => {
    if (storageKey) {
      writeStorage(storageKey, serializeCart(lines));
    }
  }, [storageKey, lines]);

  // Keep other browser tabs of the same user in step.
  useEffect(() => {
    if (!storageKey) {
      return undefined;
    }
    function handleStorage(event) {
      if (event.key === storageKey) {
        commit(parseStoredCart(event.newValue));
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [storageKey, commit]);

  const value = useMemo(
    () => ({
      lines,
      itemCount: lines.length,
      // Each action returns { lines, error } so the screen can show a message.
      add(product, quantity) {
        if (!storageKey) {
          return { lines: linesRef.current, error: 'Only customers have a shopping cart.' };
        }
        const result = addLine(linesRef.current, product, quantity);
        if (!result.error) {
          commit(result.lines);
        }
        return result;
      },
      setQuantity(productId, quantity) {
        const result = setLineQuantity(linesRef.current, productId, quantity);
        if (!result.error) {
          commit(result.lines);
        }
        return result;
      },
      remove(productId) {
        commit(removeLine(linesRef.current, productId));
      },
      clear() {
        commit([]);
      },
      refreshSnapshots(currentById) {
        commit(updateSnapshots(linesRef.current, currentById));
      },
    }),
    [lines, storageKey, commit],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
