export function FleetMark({size=36}:{size?:number}){
  return <svg width={size} height={size} aria-hidden="true" style={{flexShrink:0,boxShadow:"0 0 0 1px #ffffff35",borderRadius:"30%"}} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
<rect width="48" height="48" rx="14" fill="#112b50"/>
<path d="M8 38 17 13Q18 10 22 10H41L37 17H23L21 22H34L30 29H18L15 38Z" fill="#fff"/>
<path d="M20 38 23 32H33L29 38Z" fill="#f2b85a"/>
</svg>;
}

export function FleetLogo(){
  return <span style={{display:"inline-flex",alignItems:"center",gap:9,letterSpacing:"-.055em",fontWeight:800,lineHeight:1}}>
    <FleetMark/><span>Fleet<span style={{color:"var(--brand-accent,#ab6813)"}}>Sense</span></span>
  </span>;
}
