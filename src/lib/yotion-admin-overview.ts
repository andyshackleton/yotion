import {adminIcon} from "./yotion-admin-icons";
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
type Icon=Parameters<typeof adminIcon>[0];
export function overviewMetrics(items:{icon:Icon;label:string;value:string;detail:string}[]){
 return '<div class="overview-metrics">'+items.map(m=>'<section class="panel metric"><span class="metric-label">'+adminIcon(m.icon)+' '+esc(m.label)+'</span><strong>'+esc(m.value)+'</strong><small>'+esc(m.detail)+'</small></section>').join("")+'</div>';
}
export function overviewNextAction(title:string,description:string,actionHtml:string){
 return '<section class="next-work"><div><p>Next action</p><h2>'+esc(title)+'</h2><p>'+esc(description)+'</p></div>'+actionHtml+'</section>';
}
export function overviewFacts(facts:ReadonlyArray<readonly unknown[]>){
 return '<dl class="brief-grid">'+facts.filter(fact=>fact.length>=2&&fact[1]!==null&&fact[1]!==undefined&&fact[1]!=="").map(fact=>'<div><dt>'+esc(fact[0])+'</dt><dd>'+esc(fact[1])+'</dd></div>').join("")+'</dl>';
}
export function overviewReadiness(title:string,items:{label:string;done:boolean;url:string}[],footerHtml=""){
 const completed=items.filter(t=>t.done).length;
 return '<section class="panel"><h2>'+esc(title)+'</h2><p class="muted">'+completed+' of '+items.length+' milestones completed</p><progress max="'+Math.max(1,items.length)+'" value="'+completed+'" style="width:100%;accent-color:var(--brand)"></progress>'+items.map(t=>'<a class="task" href="'+esc(t.url)+'"><span class="milestone-icon '+(t.done?"complete":"")+'">'+adminIcon(t.done?"check":"circle")+'</span><strong>'+esc(t.label)+'</strong><small>'+(t.done?"Complete":"Pending")+'</small></a>').join("")+footerHtml+'</section>';
}
export const overviewStyles=`
 .overview-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}.metric{display:flex;flex-direction:column;gap:5px}.metric-label{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12px}.metric-label svg{color:var(--brand)}.metric strong{font-size:24px;line-height:1.2;font-weight:600}.metric small{color:var(--muted);font-size:12px}.request-overview .task{justify-content:flex-start;gap:8px}.request-overview .task strong{flex:1;font-size:13px;font-weight:500}.milestone-icon{display:flex;color:#89968f}.milestone-icon.complete{color:var(--brand)}.request-overview progress{height:8px;appearance:none;border:0;border-radius:99px;overflow:hidden;background:#e7ece9}.request-overview progress::-webkit-progress-bar{background:#e7ece9}.request-overview progress::-webkit-progress-value{background:var(--brand);border-radius:99px}.request-overview progress::-moz-progress-bar{background:var(--brand)}@media(max-width:600px){.overview-metrics{grid-template-columns:1fr}}

  .next-work{display:flex;align-items:center;justify-content:space-between;gap:1rem 2rem;flex-wrap:wrap;background:#203a34;color:white;border-radius:10px;padding:1.15rem 1.35rem;margin-bottom:1rem}
  .next-work h2{margin:.2rem 0;font-size:1.45rem}.next-work p{margin:0;color:#dfebe2}.next-work p:first-child{font-size:.85rem;font-weight:700;color:#cfe77a}
  .next-work .button{background:#cfe77a;color:#172e2b}.overview-main{display:grid;gap:1rem;align-content:start;min-width:0}
  .brief-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.85rem;margin:1rem 0}
  .brief-grid dt{font-size:.85rem;color:var(--muted)}.brief-grid dd{margin:.1rem 0;font-weight:700;overflow-wrap:anywhere}
  .notes{border-top:1px solid var(--line);padding:.8rem 0}.notes h3{margin:0;font-size:1rem}.notes p{margin:.35rem 0;white-space:pre-wrap;overflow-wrap:anywhere}
 `;
