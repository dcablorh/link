"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { getCsrfToken } from "@/lib/client";
import { blankCartWork, blankInvoiceWork, cartStorageKey, CART_STORAGE_PREFIX, hasUnsavedInvoice, parseStoredCart, type CartWork, type InvoiceWork } from "@/lib/work-drafts";

interface WorkspaceWorkState {
  invoiceBusy: "draft" | "publish" | null;
  posBusy: boolean;
  startInvoice: (kind: "draft" | "publish") => boolean;
  finishInvoice: () => void;
  startPos: () => boolean;
  finishPos: () => void;
  invoice: InvoiceWork;
  setInvoice: Dispatch<SetStateAction<InvoiceWork>>;
  cart: CartWork;
  updateCart: (update: (current: CartWork) => CartWork) => boolean;
  cartReady: boolean;
  cartStored: boolean;
  clearWork: () => void;
  sessionCurrent: () => boolean;
}

const WorkspaceWork = createContext<WorkspaceWorkState | null>(null);

function removeOtherScopedCarts(keep?: string) {
  try {
    const keys = Object.keys(sessionStorage).filter(key => key.startsWith(CART_STORAGE_PREFIX) && key !== keep);
    for (const key of keys) sessionStorage.removeItem(key);
  } catch { /* Browser storage may be unavailable. Never fall back to persistent storage. */ }
}

/** Keyed by an opaque server-derived session/user/store scope. Private invoice
 * descriptions, customer contact and notes are kept only in layout memory. */
export function WorkspaceWorkProvider({ scope, children }: { scope: string; children: ReactNode }) {
  const [invoiceBusy, setInvoiceBusy] = useState<"draft" | "publish" | null>(null);
  const invoiceLock = useRef(false);
  const [posBusy, setPosBusy] = useState(false);
  const posLock = useRef(false);
  const startInvoice = (kind: "draft" | "publish") => {
    if (invoiceLock.current) return false;
    invoiceLock.current = true; setInvoiceBusy(kind); return true;
  };
  const finishInvoice = () => { invoiceLock.current = false; setInvoiceBusy(null); };
  const startPos = () => {
    if (posLock.current) return false;
    posLock.current = true; setPosBusy(true); return true;
  };
  const finishPos = () => { posLock.current = false; setPosBusy(false); };
  const [invoice, setInvoice] = useState<InvoiceWork>(blankInvoiceWork);
  const [cart, setCart] = useState<CartWork>(blankCartWork);
  const cartRef = useRef(cart);
  const csrfAtMount = useRef<string | null>(null);
  const [cartReady, setCartReady] = useState(false);
  const [cartStored, setCartStored] = useState(true);
  const key = cartStorageKey(scope);

  useEffect(() => {
    csrfAtMount.current = getCsrfToken();
    removeOtherScopedCarts(key);
    try {
      const restored = parseStoredCart(sessionStorage.getItem(key));
      cartRef.current = restored;
      setCart(restored);
    } catch { setCartStored(false); }
    setCartReady(true);
  }, [key]);

  const sessionCurrent = useCallback(() => Boolean(csrfAtMount.current && csrfAtMount.current === getCsrfToken()), []);

  const updateCart = useCallback((update: (current: CartWork) => CartWork) => {
    if (!sessionCurrent()) return false;
    const updated = update(cartRef.current);
    cartRef.current = updated;
    setCart(updated);
    try {
      if (!updated.items.length && !updated.checkoutPending) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(updated));
      setCartStored(true);
      return true;
    } catch { setCartStored(false); return false; }
  }, [key, sessionCurrent]);

  const clearWork = useCallback(() => {
    setInvoice(blankInvoiceWork());
    csrfAtMount.current = null;
    const empty = blankCartWork();
    cartRef.current = empty;
    setCart(empty);
    removeOtherScopedCarts();
  }, []);

  useEffect(() => {
    // A different sign-in in another tab changes the csrf cookie: do not let
    // a stale workspace display or submit work under the replacement session.
    const check = () => {
      if (csrfAtMount.current !== null && !sessionCurrent()) {
        clearWork();
        window.location.reload();
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [clearWork, sessionCurrent]);

  const shouldWarn = hasUnsavedInvoice(invoice) || (!cartStored && (cart.items.length > 0 || cart.checkoutPending));
  useEffect(() => {
    if (!shouldWarn) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [shouldWarn]);

  return <WorkspaceWork.Provider value={{ invoiceBusy, posBusy, startInvoice, finishInvoice, startPos, finishPos, invoice, setInvoice, cart, updateCart, cartReady, cartStored, clearWork, sessionCurrent }}>{children}</WorkspaceWork.Provider>;
}

export function useWorkspaceWork(): WorkspaceWorkState {
  const state = useContext(WorkspaceWork);
  if (!state) throw new Error("Workspace work provider missing");
  return state;
}
