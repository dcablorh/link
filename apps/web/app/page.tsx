import { redirect } from "next/navigation";
import { Badge, Card, LinkButton } from "@sottolink/ui";
import { getSession } from "@/lib/auth";

const steps = [
  ["Issue an invoice", "Price goods or services in Ghana cedis and share a checkout link or QR code."],
  ["Accept a Testnet payment", "Customers review the amount, destination and network fee in their Stellar wallet."],
  ["Match the payment", "The invoice reference connects the ledger transfer to the right invoice and receipt."],
];

export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="flex min-h-20 items-center justify-between gap-4 border-b border-line">
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-ctl bg-ink text-white">S</span>
          SottoLink
        </a>
        <LinkButton href="/login" variant="secondary">Merchant sign in</LinkButton>
      </header>
      <main>
        <section className="grid items-center gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:gap-12 md:py-20">
          <div>
            <Badge tone="warning">Stellar Testnet</Badge>
            <h1 className="mt-4 max-w-xl text-[40px] font-semibold leading-[1.06] tracking-tight md:text-[60px]">
              Know which invoice each payment belongs to.
            </h1>
            <p className="mt-5 max-w-md text-base leading-6 text-muted">
              Send GHS-priced invoices, accept Stellar Testnet payments, and see confirmed transfers matched to the right sale.
            </p>
            <div className="mt-7">
              <LinkButton href="/login" variant="primary">Open merchant demo</LinkButton>
            </div>
          </div>
          <Card className="divide-y divide-line overflow-hidden border-line">
            {steps.map(([title, description]) => (
              <div key={title} className="px-5 py-5 sm:px-6">
                <h2 className="text-base font-semibold">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
              </div>
            ))}
          </Card>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-sm leading-6 text-muted">
        Testnet demo for merchants. Prices are displayed in GHS. Payments use the configured Stellar test asset.
      </footer>
    </div>
  );
}
