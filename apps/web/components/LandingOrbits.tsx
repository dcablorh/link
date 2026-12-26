/** Original line artwork: the paths represent invoice-specific routes through the ledger. */
export function LandingOrbits({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
    <defs><linearGradient id="sl-orbit-ink"><stop stopColor="#6f9fae" stopOpacity="0.04"/><stop offset=".48" stopColor="#a8d3d8" stopOpacity=".48"/><stop offset="1" stopColor="#d5dcc3" stopOpacity=".22"/></linearGradient></defs>
    <g stroke="url(#sl-orbit-ink)" strokeWidth="1.2">
      {Array.from({length:19},(_,i)=>{
        const offset=i*19-80;
        return <path key={i} d={`M ${-350+offset} 905 C ${270+offset} 820, ${595+offset} 330, ${797+offset} 438 S ${1007+offset} 790, ${1640+offset} -90`}/>;
      })}
    </g>
    <g stroke="#d6ebe9" opacity=".35"><circle cx="1130" cy="304" r="205"/><circle cx="1130" cy="304" r="252" strokeDasharray="2 10"/><circle cx="1130" cy="304" r="298"/></g>
    <path className="sl-orbit-pulse" d="M-90 905C 400 820 650 340 850 458S1080 760 1640-90" stroke="#9fdfda" strokeWidth="2" strokeDasharray="82 1600"/>
    <circle cx="960" cy="495" r="4" fill="#b8ded0"/><circle cx="1221" cy="129" r="5" fill="#b8ded0"/><circle cx="494" cy="709" r="4" fill="#7daabf"/>
  </svg>;
}
