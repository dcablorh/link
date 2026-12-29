"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge, Button, Card, Money, Notice, inputClass } from "@sottolink/ui";
import { BrandIcon } from "./BrandIcon";
import { apiSend, parseAmountToMinor } from "@/lib/client";

interface Product {
  id: string;
  name: string;
  sku: string | null;
  priceMinor: string;
  active: boolean;
}

export function CatalogClient({ storeId, products: initialProducts }: { storeId: string; products: Product[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [sku, setSku] = useState("");
  const [busy, setBusy] = useState(false);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [touched, setTouched] = useState({ name: false, price: false });
  const nameValid = name.trim().length > 0 && name.trim().length <= 120;
  const priceMinor = parseAmountToMinor(price, 2);
  const priceValid = priceMinor !== null;
  const nameError = !nameValid && (touched.name || name.length > 0);
  const priceError = !priceValid && (touched.price || price.length > 0);
  const [error, setError] = useState<string | null>(null);
  const focusTarget = useRef<{ id: string; action: "cancel" | "archive" | "archived" } | null>(null);
  useEffect(() => {
    const target = focusTarget.current;
    if (!target || busy) return;
    const row = Array.from(document.querySelectorAll<HTMLElement>("[data-catalog-product]")).find((el) => el.dataset.catalogProduct === target.id);
    row?.querySelector<HTMLElement>(`[data-catalog-focus="${target.action}"]`)?.focus();
    focusTarget.current = null;
  }, [archiveId, products, busy]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || priceMinor === null || !nameValid) {
      setError("Enter a product name and a price in GHS.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { product } = await apiSend<{ product: Product }>("/api/catalog", "POST", {
        storeId, name, priceMinor, sku: sku.trim() || undefined,
      });
      setProducts((items) => [...items, product].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setPrice("");
      setSku("");
      setTouched({ name: false, price: false });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not add this product.");
    } finally {
      setBusy(false);
    }
  }

  async function archive(id: string) {
    setBusy(true);
    setError(null);
    try {
      await apiSend(`/api/catalog/${id}`, "DELETE");
      setProducts((items) => items.map((item) => item.id === id ? { ...item, active: false } : item));
      focusTarget.current = { id, action: "archived" };
      setArchiveId(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not archive this product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Card className="p-5"><div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-ctl bg-cloud text-accent"><BrandIcon name="catalog"/></span><div><h2 className="font-semibold">Add a product</h2><p className="text-xs text-muted">Make a new item available to cashiers.</p></div></div>
        <form onSubmit={create} className="grid items-end gap-3 lg:grid-cols-[2fr_1fr_1fr_auto]">
          <div><label className="text-sm font-medium" htmlFor="catalog-name">Product name</label><input id="catalog-name" className={inputClass} required maxLength={120} value={name} aria-invalid={nameError || undefined} aria-describedby={nameError ? "catalog-name-error" : undefined} onBlur={() => setTouched(prev => ({ ...prev, name: true }))} onChange={(e) => { setName(e.target.value); setError(null); }} />{nameError ? <p id="catalog-name-error" className="mt-1 text-xs text-danger">Enter a product name.</p> : null}</div>
          <div><label className="text-sm font-medium" htmlFor="catalog-price">Price (GHS)</label><input id="catalog-price" className={inputClass} required inputMode="decimal" value={price} aria-invalid={priceError || undefined} aria-describedby={priceError ? "catalog-price-error" : undefined} onBlur={() => setTouched(prev => ({ ...prev, price: true }))} onChange={(e) => { setPrice(e.target.value); setError(null); }} />{priceError ? <p id="catalog-price-error" className="mt-1 text-xs text-danger">Enter a non-negative price with up to two decimal places.</p> : null}</div>
          <label className="text-sm font-medium">SKU (optional)<input className={inputClass} maxLength={64} value={sku} onChange={(e) => setSku(e.target.value)} /></label>
          <Button type="submit" disabled={busy || !nameValid || !priceValid}>{busy ? "Working…" : "Add product"}</Button>
        </form>
      </Card>
      <Card className="overflow-hidden">
        {products.length ? (
          <ul className="divide-y divide-line">
            {products.map((product, index) => (
              <li key={product.id} data-catalog-product={product.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-cloud text-accent"><BrandIcon name="catalog"/></span><div className="min-w-0">
                  <p className="break-words font-medium">{product.name}</p>
                  <p className="text-sm text-muted"><Money amount={product.priceMinor} decimals={2} code="GHS" />{product.sku ? ` · ${product.sku}` : ""}</p>
                </div></div>
                {!product.active ? <span tabIndex={-1} data-catalog-focus="archived" className="rounded-ctl"><Badge tone="neutral">Archived</Badge></span> : archiveId === product.id ? (
                  <div className="sl-feedback flex flex-wrap items-center gap-2 rounded-ctl border border-warn/25 bg-warn/5 p-3">
                    <p className="text-sm">Remove from future POS sales?</p>
                    <Button size="sm" variant="secondary" disabled={busy} aria-label={`Confirm archive ${product.name}${product.sku ? ", " + product.sku : ""}, row ${index + 1}`} onClick={() => archive(product.id)}>Confirm archive</Button>
                    <Button size="sm" variant="secondary" data-catalog-focus="cancel" disabled={busy} onClick={() => { focusTarget.current = { id: product.id, action: "archive" }; setArchiveId(null); }}>Cancel</Button>
                  </div>
                ) : (
                  <Button variant="secondary" data-catalog-focus="archive" disabled={busy} aria-label={`Archive ${product.name}${product.sku ? ", " + product.sku : ""}, row ${index + 1}`} onClick={() => { focusTarget.current = { id: product.id, action: "cancel" }; setArchiveId(product.id); }}>Archive</Button>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="p-4 text-sm text-muted">Add a product to make it available at the point of sale.</p>}
      </Card>
    </div>
  );
}
