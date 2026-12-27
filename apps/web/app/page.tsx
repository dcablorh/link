import { redirect } from "next/navigation";
import { LinkButton } from "@sottolink/ui";
import { BrandMark, BrandIcon } from "@/components/BrandIcon";
import { PublicNav } from "@/components/PublicNav";
import { getSession } from "@/lib/auth";
import { LandingTrace } from "@/components/LandingTrace";


import "./landing.css";

const TESTNET_TX = "eedb727dedc0971b04190df1f5e9ca3e1b9705649d20b1e9e33183a6fb58e91f";
const features = [
 {icon:"invoices",title:"Invoices that know what they’re for",description:"Build an itemized invoice in Ghana cedis. Give customers a shareable checkout link or QR code, tied to a unique invoice reference."},
 {icon:"pos",title:"A counter that keeps up",description:"Choose catalog items, enter a custom sale amount, build the cart and generate a checkout without leaving the POS."},
 {icon:"payments",title:"One place for verified transfers",description:"When a finalized Stellar transfer is indexed, see the received amount, applied amount, asset and actual transaction reference."},
 {icon:"exceptions",title:"Handle the payments that don’t fit",description:"Partial, late, wrong-asset and excess payments are not silently counted as completed sales. Review unmatched cases from a dedicated queue."},
 {icon:"refunds",title:"Refund with a clear record",description:"Start from a verified payment, specify the amount and destination, and use the configured owner-approval workflow."},
 {icon:"reports",title:"Close the day with confidence",description:"Look back at invoice and settlement totals, payment events and refunds. Export the daily report as a CSV for your records."},
];
const workflow=[
 {n:"01",icon:"invoices",title:"Create an invoice",body:"Enter the products or services, prices in GHS, discounts and tax. Save a draft or publish when ready."},
 {n:"02",icon:"link",title:"Share the payment link",body:"Give the customer a checkout URL or QR. Its unique Stellar routing address distinguishes the invoice without requiring a manual memo."},
 {n:"03",icon:"payments",title:"Review and pay",body:"The customer sees the local total, quoted asset amount, expiry and network. A supported wallet reviews the exact transfer before signing."},
 {n:"04",icon:"check",title:"Reconcile and issue a receipt",body:"SottoLink credits finalized ledger evidence against the invoice. If anything differs, it stays visible for review. Verified payments receive a receipt."},
];
const roles=[
 {initial:"A",role:"Business owner",label:"Keep the whole store in view",body:"Manage invoices, payments, catalog and operational settings. Review exceptions and approve refunds against verified payments.",tasks:["See the store’s settlement overview","Approve or reject refund requests","Manage scoped API keys"]},
 {initial:"K",role:"Cashier",label:"Move the line along",body:"Build a cart from the catalog, enter amounts, open a customer checkout and manage a shift without navigating the owner’s controls.",tasks:["Start and close a shift","Prepare a checkout from the cart","See invoice and payment status"]},
 {initial:"A",role:"Accountant",label:"Give every payment a paper trail",body:"Review incoming payments and exceptions, trace transaction references, and download settlement reports without creating invoices.",tasks:["Review the reconciliation queue","Read invoices and verified payments","Export the daily report"]},
];
const faq=[
 ["What does SottoLink do?","It helps a merchant create an invoice, share a Stellar checkout, and match finalized transfers to the correct invoice. Payments that cannot be matched cleanly remain visible for review."],
 ["Do customers have to create a SottoLink account?","A customer can open a shared invoice checkout without signing into the merchant workspace. The wallet handles payment review and signing."],
 ["Can I price my invoices in Ghana cedis?","Yes. The demo prices invoices in GHS and displays a quoted Stellar asset amount. The current exchange rate is a disclosed reference fixture, not a live market feed, and GHS is not the settlement asset."],
 ["What if someone pays only part of an invoice, or pays the wrong amount?","The reconciliation engine tracks received and outstanding amounts. Exceptions and excess, late or incorrect-asset transfers are surfaced for review instead of being treated automatically as a fully paid invoice."],
 ["When is a receipt issued?","Only after a payment is verified against a finalized ledger record. Receipt pages include the invoice reference, asset, amount and transaction evidence."],
 ["Is this ready for real-money payments?","This is a Stellar Testnet demonstration. Mainnet payouts, production exchange-rate integration, payment-provider coverage and real-money deployment are not enabled or verified in this version."],
];


export default async function HomePage() {
 if (await getSession()) redirect("/dashboard");
 return <div className="sl-landing">
  <PublicNav/>
  <main>
   <section className="hero-field sky">
    <div className="sky-art" aria-hidden="true"/>
    <div className="sl-wrap sky-copy">
     <a className="network" href="#testnet-evidence"><i/> Stellar Testnet <span>•</span> Demo workspace <BrandIcon name="arrow"/></a>
     <h1>Every payment<br/> <em>finds its invoice.</em></h1>
     <p>Price a sale in Ghana cedis, share one checkout link and see which Stellar transfer paid the bill.</p>
     <div className="sky-actions">
      <LinkButton href="/login" className="sl-landing-button">Open merchant demo <BrandIcon name="arrow"/></LinkButton>
      <a href="#merchant-workflow">How it works <span aria-hidden="true">↓</span></a>
     </div>
    </div>
    <a className="match-note" href="#product">
     <span><BrandIcon name="check"/></span><span><small>Example · Invoice #42</small><strong>Payment matched</strong></span><BrandIcon name="arrow"/>
    </a>
   </section>
   <section className="sl-wrap demo-flow" id="product">
    <div><p className="overline">Try the payment flow</p>
     <h2>One sale.<br/><em>One reference.</em></h2>
     <p className="sl-large-copy">Two customers pay the same amount. How do you tell their orders apart?</p>
     <p className="sl-body-copy">Each invoice gets its own Stellar address. Follow this sample order from an Accra store to see how the payment gets matched, even without a memo.</p>
    </div>
    <LandingTrace/>
   </section>

   <section id="merchant-workflow" aria-labelledby="flow-title" className="sl-workflow">
     <div className="sl-wrap sl-editorial-section">
      <div className="sl-section-label"><span>How it works</span><span>Follow the reference.</span></div>
      <div className="sl-section-intro"><h2 id="flow-title">From the counter<br/><em>to the ledger.</em></h2><p>A wallet signature starts a transfer. Only a finalized ledger record confirms the payment.</p></div>
      <div className="sl-process-line">
       {workflow.map(step=><article key={step.n} className="sl-process-step"><div className="sl-step-top"><span>{step.n}</span><BrandIcon name={step.icon}/></div><h3>{step.title}</h3><p>{step.body}</p></article>)}
      </div>
      <a href="/login" className="sl-inline-link">Try the merchant workspace <BrandIcon name="arrow"/></a>
     </div>
   </section>

   <section className="sl-capabilities tools">
     <div className="sl-wrap sl-editorial-section">
      <div className="sl-section-label"><span>Workspace</span><span>Built around the sale.</span></div>
      <div className="sl-section-intro"><h2>Your store’s<br/><em>daily tools.</em></h2><p>Start with an invoice or the POS. Then follow the money through the ledger, exceptions, refunds and your daily report.</p></div>
      <div className="tool-browser">
       {features.map((f,i)=><details key={f.title} name="tool" open={i===0}>
        <summary><BrandIcon name={f.icon}/>{f.title}<span>+</span></summary>
        <p>{f.description}</p>
       </details>)}
      </div>
      <a href="/login" className="sl-inline-link">Explore the merchant workspace <BrandIcon name="arrow"/></a>
     </div>
   </section>

   <section id="teams" className="sl-wrap sl-editorial-section sl-team">
    <div className="sl-section-label"><span>Team access</span><span>Different jobs, shared records.</span></div>
    <div className="sl-section-intro"><h2>The right tools<br/><em>for the right person.</em></h2><p>Owners, cashiers and accountants work from the same store records, with permissions suited to their responsibilities.</p></div>
    <div className="sl-team-list">{roles.map((role,i)=><article key={role.role} className="sl-role"><div className="sl-role-badge"><span>{role.initial}</span><small>0{i+1}</small></div><div><p className="sl-role-label">{role.role}</p><h3>{role.label}</h3><p>{role.body}</p></div><ul>{role.tasks.map(t=><li key={t}><BrandIcon name="check"/>{t}</li>)}</ul></article>)}</div>
   </section>

   <section id="testnet-evidence" className="sl-ledger-evidence">
    <div className="sl-wrap sl-editorial-section sl-evidence-grid">
     <div><div className="sl-section-label"><span>Ledger evidence</span><span>Check the source.</span></div><h2>A receipt you can <em>verify.</em></h2><p className="sl-large-copy">A SottoLink receipt points to the network, amount, asset, reference and transaction hash. In the checkout demonstration, SottoLink matched a finalized XLM transfer and generated a receipt.</p><p className="sl-body-copy">The quote source is disclosed, so merchants and customers can distinguish the local estimate from the settled asset.</p></div>
     <article className="sl-evidence-receipt"><div className="sl-evidence-stamp"><BrandMark/><span>Verified transaction example</span></div><p className="sl-evidence-amount">0.0000001 <small>XLM</small></p><dl><div><dt>Network</dt><dd>Stellar Testnet</dd></div><div><dt>Ledger</dt><dd>6,454,976</dd></div><div className="sl-evidence-hash"><dt>Transaction hash</dt><dd>{TESTNET_TX}</dd></div></dl><a href={`https://stellar.expert/explorer/testnet/tx/${TESTNET_TX}`} target="_blank" rel="noopener noreferrer" className="sl-inline-link">Verify on Stellar Expert <BrandIcon name="arrow"/></a></article>
    </div>
   </section>

   <section id="faq" className="sl-wrap sl-editorial-section sl-faq">
    <div><div className="sl-section-label"><span>Good to know</span></div><h2>Questions before <em>your first sale?</em></h2><p className="sl-body-copy">Understand checkout, quoted amounts and receipt verification before exploring the workspace.</p></div>
    <div className="sl-faq-list">{faq.map(([question,answer],i)=><details key={question}><summary><span className="sl-faq-number">0{i+1}</span><span>{question}</span><span className="sl-faq-plus" aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
   </section>

   <section className="hero-field marketing-cta sl-landing-cta">
     <div className="sl-cta-orbits" aria-hidden="true"><i/><i/><i/></div>
     <div className="sl-wrap sl-cta-inner"><BrandMark className="h-14 w-14"/><p className="sl-kicker"><span className="sl-kicker-line"/> See it in action</p><h2>Make your next invoice<br/><em>easier to follow.</em></h2><p>Try the merchant experience using the owner, cashier or accountant demo. No real funds are needed.</p><LinkButton href="/login" className="sl-landing-button">Open merchant demo <BrandIcon name="arrow"/></LinkButton></div>
   </section>
  </main>
  <footer className="sl-dark sl-landing-footer">
   <div className="sl-wrap">
    <div className="sl-footer-links">
     <div><a href="/" className="sl-footer-brand"><BrandMark className="h-12 w-12"/> SottoLink</a><p>The merchant invoice and payment workspace built to keep the sale, its transfer and its receipt together.</p></div>
     <nav aria-label="Product footer navigation"><h3>Explore</h3><ul>{[["#product","What SottoLink solves"],["#merchant-workflow","How it works"],["#teams","For your team"],["#faq","Questions and answers"]].map(([href,label])=><li key={href}><a href={href}>{label}</a></li>)}</ul></nav>
     <nav aria-label="Resources footer navigation"><h3>Resources</h3><ul><li><a href="#testnet-evidence">Ledger evidence</a></li><li><a href="/login">Merchant demo</a></li><li><a href="https://github.com/dcablorh/link" target="_blank" rel="noopener noreferrer">Project repository <BrandIcon name="arrow"/></a></li></ul></nav>
    </div>
    <div className="sl-footer-disclaim"><span>GHS is the display currency; settlement uses the configured Stellar asset.</span><span>Explore the demo without real funds.</span></div>
    <div className="sl-footer-word" aria-hidden="true">Sotto<em>Link.</em></div>
   </div>
  </footer>
 </div>;
}
