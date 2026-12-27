"use client";

import { useId, useState } from "react";
import { BrandIcon } from "./BrandIcon";

const scenes = [
  { key: "invoice", title: "Invoice", icon: "invoices", status: "OPEN", detail: "Create a GHS-priced invoice with one unique payment reference.", caption: "The sale has its own checkout address before any payment is received.", ledger: "Awaiting payment", tag: "Not settled" },
  { key: "checkout", title: "Checkout", icon: "payments", status: "READY TO REVIEW", detail: "The customer reviews the quote, settlement asset and destination in their wallet.", caption: "A checkout quote or wallet review does not settle the invoice.", ledger: "Awaiting ledger evidence", tag: "Not settled" },
  { key: "ledger", title: "Ledger", icon: "check", status: "MATCHED EXAMPLE", detail: "Once a finalized transfer matches its invoice reference, the merchant can trace the payment.", caption: "A matched record can produce a receipt. This example is illustrative, not a live transfer.", ledger: "Reference matched", tag: "Verified example" },
] as const;

export function LandingTrace() {
  const [selected, setSelected] = useState(0);
  const scene = scenes[selected]!;
  const uid = useId();
  const gradient = `${uid}-trace-gradient`;
  return (
    <figure className="hero-stage sl-trace" data-scene={scene.key} aria-label="Interactive illustrative invoice-to-ledger journey">
      <div className="sl-trace-head">
        <span><span className="sl-trace-dot"/> The payment trail</span>
        <span>EXAMPLE / 042</span>
      </div>
      <div className="sl-trace-graphic">
        <svg className="sl-trace-routing" viewBox="0 0 480 330" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradient}><stop stopColor="#9dd4d0"/><stop offset="1" stopColor="#77aacc"/></linearGradient>
          </defs>
          <path d="M18 64h62q20 0 20 20v170q0 30 30 30h324M2 102h82q30 0 30 30v75q0 43 48 43h292M88 10v52h282q28 0 28 28v205M39 308h238q54 0 54-54V144q0-40 40-40h102" stroke="#a8d8d3" strokeOpacity=".2" strokeDasharray="3 7"/>
          <path d="M52 172h83q26 0 26-26v-18q0-22 24-22h150q26 0 26 26v74q0 27 29 27h82" stroke="#95bbb7" strokeOpacity=".5" strokeWidth="2"/>
          <path className="sl-trace-current" d="M52 172h83q26 0 26-26v-18q0-22 24-22h150q26 0 26 26v74q0 27 29 27h82" stroke={`url(#${gradient})`} strokeWidth="4" strokeLinecap="round"/>
          {[ [51,172],[161,146],[361,206],[470,233] ].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="4.5" fill="#b0ded6"/>)}
          <circle cx="61" cy="286" r="5" fill="#789fc5"/><circle cx="398" cy="90" r="5" fill="#c4dbc2"/>
        </svg>
        <div className="sl-trace-label">INVOICE<br/><span>REF / 042</span></div>
        <div className="sl-invoice-paper" key={scene.key}>
          <div className="sl-paper-top"><BrandIcon name={scene.icon}/><span>{scene.status}</span></div>
          <p className="sl-paper-store">Accra Threads <span>#42</span></p>
          <span className="sl-paper-desc">Market tote order</span>
          <p className="sl-paper-amount">120.00 <small>GHS</small></p>
          <div className="sl-paper-rule"/>
          <div className="sl-paper-foot"><span>Unique reference #42</span><BrandIcon name="link"/></div>
        </div>
        <div className="sl-ledger-paper">
          <BrandIcon name={selected === 2 ? "check" : "reports"}/>
          <div><span>Merchant ledger / #42</span><strong>{scene.ledger}</strong></div>
          <span className="sl-ledger-tag">{scene.tag}</span>
        </div>
      </div>
      <div className="sl-trace-controls" role="group" aria-label="Explore payment stages">
        {scenes.map((item,index)=><button key={item.key} type="button" aria-pressed={index===selected} onClick={()=>setSelected(index)}>
          <span className="sl-control-index">0{index+1}</span><span>{item.title}</span><BrandIcon name={item.icon}/>
        </button>)}
      </div>
      <figcaption className="sl-trace-caption" aria-live="polite">
        <p>{scene.detail}</p>
        <span>{scene.caption} No funds are transferred.</span>
      </figcaption>
    </figure>
  );
}
