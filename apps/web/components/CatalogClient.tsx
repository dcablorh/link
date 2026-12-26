"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, EmptyState, Field, Money, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend, parseAmountToMinor } from "@/lib/client";

export interface CatalogProductView {
  id: string;
  name: string;
  sku: string | null;
  priceMinor: string;
  active: boolean;
}

export function CatalogClient({
  initialProducts,
  canManage,
  currency,
  decimals,
}: {
  initialProducts: CatalogProductView[];
  canManage: boolean;
  currency: string;
  decimals: number;
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const minor = parseAmountToMinor(price, decimals);
    if (!name.trim()) {
      setError("Enter a product name.");
      return;
    }
    if (minor === null || BigInt(minor) <= 0n) {
      setError(`Enter a valid ${currency} price greater than zero.`);
      return;
    }
    setBusy(true);
    try {
      const res = await apiSend<{ product: CatalogProductView }>("/api/catalog", "POST", {
        name: name.trim(),
        sku: sku.trim() || undefined,
        priceMinor: minor,
      });
      setProducts((prev) => [res.product, ...prev]);
      setName("");
      setSku("");
      setPrice("");
      setNotice(`Added "${res.product.name}" to the store catalog.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create product.");
    } finally {
      setBusy(false);
    }
  }

  async function onArchive(id: string, productName: string) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await apiSend(`/api/catalog/${id}`, "DELETE");
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, active: false } : p)));
      setNotice(`Archived "${productName}".`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not archive product.");
    } finally {
      setBusy(false);
    }
  }

  const active = products.filter((p) => p.active);
  const archived = products.filter((p) => !p.active);

  return (
    <div className="space-y-6">
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}

      {canManage ? (
        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold">Add product</h2>
          <form onSubmit={onCreate} className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <Field label="Product name" htmlFor="cat-name">
                <input
                  id="cat-name"
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Cold Brew Bottle"
                  required
                />
              </Field>
            </div>
            <Field label="SKU (optional)" htmlFor="cat-sku">
              <input
                id="cat-sku"
                className={inputClass}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="CB-01"
              />
            </Field>
            <Field label={`Price (${currency})`} htmlFor="cat-price">
              <input
                id="cat-price"
                className={inputClass}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="45.00"
                inputMode="decimal"
                required
              />
            </Field>
            <div className="sm:col-span-4">
              <Button type="submit" disabled={busy}>
                {busy ? "Saving..." : "Add to catalog"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <section aria-label="Active products">
        <h2 className="mb-2 text-base font-semibold">Active ({active.length})</h2>
        {active.length === 0 ? (
          <EmptyState
            title="No active products"
            body="Add items here so cashiers can tap them directly on the POS screen."
          />
        ) : (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {active.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    {p.sku ? <p className="font-mono text-[12px] text-muted">SKU: {p.sku}</p> : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <Money amount={p.priceMinor} decimals={decimals} code={currency} className="text-sm font-semibold" />
                    {canManage ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => onArchive(p.id, p.name)}
                      >
                        Archive
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {archived.length > 0 ? (
        <section aria-label="Archived products">
          <h2 className="mb-2 text-base font-semibold">Archived ({archived.length})</h2>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {archived.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-muted">
                  <div className="flex items-center gap-2">
                    <span>{p.name}</span>
                    {p.sku ? <span className="font-mono text-[12px]">({p.sku})</span> : null}
                    <Badge tone="neutral">Archived</Badge>
                  </div>
                  <Money amount={p.priceMinor} decimals={decimals} code={currency} />
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
