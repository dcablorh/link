import { redirect } from "next/navigation";
import { Badge, Card, LinkButton } from "@sottolink/ui";
import { getSession } from "@/lib/auth";

const steps = [
  ["Issue an invoice", "Set prices in Ghana cedis and share a checkout link or QR code."],
  ["Take a payment", "Let the customer review the amount, destination and network fee in their Stellar wallet."],
  ["Close the invoice", "Match the finalized transfer to its invoice reference and issue a receipt."],
];

const testnetTransaction = "eedb727dedc0971b04190df1f5e9ca3e1b9705649d20b1e9e33183a6fb58e91f";

export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-[1328px] px-4 sm:px-8">
      <header className="sticky top-3 z-20 mx-auto my-3 flex min-h-16 max-w-5xl items-center justify-between gap-3 rounded-[32px] border border-line/60 bg-surface/90 px-3 backdrop-blur-md sm:my-5 sm:px-5">
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight">
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-charcoal text-cloud">S</span>
          SottoLink
        </a>
        <nav aria-label="Public navigation" className="flex items-center gap-3">
          <a href="#merchant-workflow" className="hidden min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted hover:bg-cloud sm:inline-flex">
            How it works
          </a>
          <LinkButton href="/login" variant="secondary">Merchant sign in</LinkButton>
        </nav>
      </header>
      <main className="space-y-12 pb-12 sm:space-y-20 sm:pb-20">
        <section className="grid items-center gap-8 rounded-[32px] bg-[image:var(--hero-sky)] px-5 py-10 sm:px-10 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-12 lg:px-16 lg:py-20">
          <div>
            <Badge tone="accent">Stellar Testnet</Badge>
            <h1 className="mt-4 max-w-[12ch] text-[40px] font-semibold leading-none tracking-[-0.03em] sm:text-[64px] xl:text-[80px]">
              Keep sales and payments in sync.
            </h1>
            <p className="mt-5 max-w-[32rem] text-lg leading-[1.4] text-muted sm:text-xl">
              Create invoices in GHS, share a Stellar checkout, and see which sale each payment belongs to.
            </p>
            <div className="mt-6">
              <LinkButton href="/login" className="px-5 text-base">Open merchant demo</LinkButton>
            </div>
          </div>
          <figure aria-label="Same invoice in checkout and the merchant ledger" className="min-w-0">
            <div className="relative px-2 pb-1 sm:px-5">
              <div className="mr-5 rounded-[24px] border border-white/80 bg-surface p-4 shadow-[var(--shadow-preview)] sm:mr-10 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <p className="text-sm font-semibold">Accra Threads</p>
                  <span className="rounded-full bg-cloud px-2.5 py-1 text-xs text-muted">Example checkout</span>
                </div>
                <div className="mt-3 rounded-[18px] bg-cloud px-4 py-5">
                  <p className="text-sm text-muted">Market tote order</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                    120.00 <span className="text-base text-muted">GHS</span>
                  </p>
                </div>
                <p className="mt-3 text-xs text-muted">Invoice reference <span className="rounded-full bg-cloud px-2 py-1 font-mono text-accent">#42</span></p>
              </div>
              <div className="relative -mt-1 ml-5 rounded-[22px] border border-line/70 bg-surface px-4 py-4 shadow-[var(--shadow-preview)] sm:ml-10 sm:px-5">
                <p className="text-xs text-muted">Merchant ledger</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Invoice #42</p>
                  <Badge tone="success">Matched example</Badge>
                </div>
              </div>
            </div>
            <figcaption className="mt-3 px-2 text-sm leading-5 text-muted sm:px-5">
              One reference connects the customer’s checkout and the merchant’s ledger.
            </figcaption>
          </figure>
        </section>
        <section aria-labelledby="merchant-workflow" className="scroll-mt-24">
          <h2 id="merchant-workflow" className="mb-5 text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:mb-8 sm:text-[40px]">
            From invoice to receipt
          </h2>
          <div className="grid gap-3 md:grid-cols-3 sm:gap-4">
            {steps.map(([title, description]) => (
              <Card tone="cloud" as="article" key={title} className="p-5 sm:p-8">
                <h3 className="text-2xl font-semibold leading-tight tracking-[-0.03em]">{title}</h3>
                <p className="mt-3 text-base leading-6 text-muted">{description}</p>
              </Card>
            ))}
          </div>
        </section>
        <section aria-labelledby="testnet-evidence" className="grid items-start gap-6 rounded-[28px] bg-charcoal p-5 text-cloud sm:p-8 md:grid-cols-[0.9fr_1.1fr] md:gap-10">
          <div>
            <h2 id="testnet-evidence" className="text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">
              A payment you can trace
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-cloud/80">
              In the Testnet checkout test, SottoLink matched a finalized XLM transfer and generated its receipt.
            </p>
          </div>
          <dl className="grid gap-3 rounded-[20px] bg-white/10 p-4 text-sm sm:p-5">
            <div className="flex flex-wrap justify-between gap-2"><dt>Ledger</dt><dd className="tabular-nums">6,454,976</dd></div>
            <div className="flex flex-wrap justify-between gap-2"><dt>Payment</dt><dd className="tabular-nums">0.0000001 XLM</dd></div>
            <div className="min-w-0 border-t border-white/20 pt-3">
              <dt className="mb-1">Transaction hash</dt>
              <dd className="break-all font-mono text-xs leading-5 text-cloud/85">{testnetTransaction}</dd>
              <a href={`https://stellar.expert/explorer/testnet/tx/${testnetTransaction}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 font-medium text-cloud hover:bg-white/10">Verify transaction on Stellar Expert ↗</a>
            </div>
          </dl>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-sm leading-6 text-muted">
        SottoLink Testnet demo. GHS is the display currency. Payment uses the configured Stellar test asset.
      </footer>
    </div>
  );
}
