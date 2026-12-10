import { adminIcon } from "./yotion-admin-icons";
import { escapeOrderHtml as escapeHtml } from "./yotion-order-progress";

type AdminSection = "orders" | "demos" | "outreach" | "prospects" | "shared-media";

const navigation = [
  { section: "orders", label: "Paid orders", href: "/admin/orders",
    icon: "bag" },
  { section: "demos", label: "Demo requests", href: "/admin/demo-requests",
    icon: "monitor" },
  { section: "prospects", label: "Prospects", href: "/admin/prospects", icon: "book" },
  { section: "outreach", label: "Outreach", href: "/admin/outreach", icon: "send" },
  { section: "shared-media", label: "Shared media", href: "/admin/shared-media", icon: "images" },
] as const;

const shellStyles = `
  :root{
    --yotion-ink:#172e2b;--yotion-green:#175e4c;--yotion-deep:#203a34;--yotion-accent:#cfe77a;
    --yotion-muted:#52665b;--yotion-line:#dce6dd;--yotion-paper:#f0f2f4;--yotion-surface:#fff;
    --admin-header-height:56px;--yotion-font:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--yotion-control-size:.875rem;
    --yotion-radius:12px;--yotion-shadow:0 1px 2px #172e2b0c,0 3px 10px #172e2b08
  }
  *{box-sizing:border-box}
  body.yotion-admin{margin:0;background:var(--yotion-paper);color:var(--yotion-ink);font:400 14px/1.5 var(--yotion-font)}
  .yotion-admin :focus-visible{outline:3px solid #37836d;outline-offset:3px}
  .yotion-admin .admin-skip{position:absolute;top:-8rem;left:1rem;z-index:20;background:white;color:var(--yotion-green);padding:.55rem .9rem}
  .yotion-admin .admin-skip:focus{top:1rem}
  .admin-shell{display:grid;grid-template-columns:64px minmax(0,1fr);min-height:calc(100vh - var(--admin-header-height));background:var(--yotion-paper)}
  .admin-shell .admin-sidebar{position:sticky;top:var(--admin-header-height);height:calc(100dvh - var(--admin-header-height));overflow:auto;background:#fff;color:var(--yotion-ink);border-right:1px solid var(--yotion-line);
    padding:16px 8px;display:flex;flex-direction:column;gap:1rem}
  .admin-topbar .admin-brand,.admin-access .admin-brand{display:inline-flex;align-items:center;gap:.7rem;color:inherit;text-decoration:none;font:700 1.25rem/1.2 var(--yotion-font);letter-spacing:-.025em}
  .admin-sidebar .admin-brand{padding:.1rem .55rem 1.25rem;border-bottom:1px solid var(--yotion-line)}
  .admin-brand img{display:block;flex:none;width:36px;height:36px;background:#eff5e9;border-radius:9px;padding:5px}
  .admin-brand small{display:block;margin-top:.18rem;font:400 .8rem/1.3 var(--yotion-font);letter-spacing:0;color:var(--yotion-muted)}
  .admin-sidebar .admin-primary-nav{display:grid;gap:.28rem;margin:0}
  .admin-sidebar .admin-primary-nav a{display:flex;align-items:center;gap:.65rem;min-height:44px;padding:10px;justify-content:center;
    color:var(--yotion-muted);background:transparent;border:1px solid transparent;text-decoration:none;border-radius:12px;font:400 .875rem/1.35 var(--yotion-font)}
  .admin-primary-nav svg{width:22px;height:22px;flex:none}
  .admin-sidebar .admin-primary-nav a[aria-current]{color:var(--yotion-green);background:#eaf2e8;border-color:transparent;box-shadow:none;font-weight:700}
  .admin-sidebar .admin-primary-nav a:hover:not([aria-current]){background:#edf3e9}
  .admin-sidebar :focus-visible{outline-color:var(--yotion-accent)}
  .admin-sign-out{margin:0}
  .admin-topbar .admin-sign-out button{display:inline-flex;align-items:center;gap:.8rem;min-height:36px;margin:0;padding:.3rem 0;background:transparent;color:var(--yotion-muted);border:0;border-radius:6px;font:400 1rem var(--yotion-font);cursor:pointer}
  .admin-topbar .admin-sign-out svg{width:24px;height:24px;margin-right:.3rem}
  .admin-topbar .admin-sign-out button:hover{background:#edf3e9}
  .admin-frame{min-width:0}
  .admin-topbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:1rem;height:var(--admin-header-height);background:white;border-bottom:1px solid var(--yotion-line);padding:0 clamp(1rem,3vw,2rem)}
  .admin-topbar .admin-brand img{width:30px;height:28px;background:none;padding:0;border-radius:0}
  .admin-shell .admin-content{width:100%;min-width:0;max-width:none;margin:0 auto;padding:20px 24px}
  .yotion-admin :is(button,input,select,textarea){font-family:var(--yotion-font)}
  .admin-content :is(h1,h2,h3){font-family:var(--yotion-font);font-weight:500;color:inherit}
  .admin-content h1{font-size:24px;line-height:1.12;letter-spacing:-.045em;overflow-wrap:anywhere}
  .admin-content .container>.title{background:transparent;color:var(--yotion-ink);border-radius:0;padding:4px 0;min-height:0}
  .admin-content .container>.title .status{background:#e3eee7;color:var(--yotion-ink);font-weight:700}
  .admin-content .next-work{background:#e8f1e7;color:var(--yotion-ink);border:1px solid #bfd5c5}
  .admin-content .next-work p{color:var(--yotion-muted)}.admin-content .next-work p:first-child{color:var(--yotion-green)}
  .admin-content .next-work .button{background:var(--yotion-green);color:white}
  .admin-content .admin-heading{margin:0 0 .45rem}
  .admin-content :is(.panel,.pane,.card,.publish-panel,.workspace-card){border:1px solid var(--yotion-line);border-radius:var(--yotion-radius);box-shadow:var(--yotion-shadow)}
  .admin-content :is(.panel,.pane,.card,.publish-panel)>h2{letter-spacing:-.022em}
  .admin-content :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){
    font:400 var(--yotion-control-size)/1.45 var(--yotion-font);color:var(--yotion-ink);border:1px solid #9fb3a7;border-radius:7px;background:white
  }
  .admin-content :is(input,select,textarea):focus{border-color:var(--yotion-green)}
  .admin-content :is(.button,.outline-button,.queue-link,button.primary){font:400 var(--yotion-control-size)/1.35 var(--yotion-font);min-height:38px;border-radius:7px;align-content:center}
  .admin-content .tabs{gap:.4rem;margin:1.35rem 0 1.5rem}
  .admin-content .tabs a{padding:.67rem .9rem;font-size:.93rem;border-radius:6px 6px 0 0}
  .admin-content .tabs a[aria-current]{background:#eaf2e8}
  .admin-access{width:min(100% - 2rem,28rem);margin:clamp(2rem,10vh,6rem) auto}
  .admin-access .admin-brand small{color:var(--yotion-muted)}
  .admin-access .admin-access-card{margin-top:1.25rem;background:white;border:1px solid var(--yotion-line);border-radius:var(--yotion-radius);box-shadow:var(--yotion-shadow);padding:clamp(1.1rem,5vw,2rem)}
  .admin-nav-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .admin-content .container>.title h1{font-size:24px;margin:0;line-height:1.25;letter-spacing:-.035em}
  .admin-content .workspace-layout{margin-top:16px;gap:16px;grid-template-columns:176px minmax(0,1fr)}
  .admin-content .workspace-layout>.tabs{margin:0}
  .admin-content .panel{padding:16px}
  .admin-content .panel>h2{font-size:16px;margin:0 0 12px}
  .admin-content .next-work{padding:16px;margin-bottom:16px;background:#fff;border:1px solid var(--yotion-line);border-radius:12px}
  .admin-content .next-work h2{font-size:18px}
  .admin-content .crumb{margin-bottom:6px;font-size:12px}
  @media(max-width:900px){.admin-content .workspace-layout{grid-template-columns:1fr}}
  .admin-content .workspace-layout>.tabs{background:transparent;border:0;border-radius:0;padding:0;box-shadow:none}
  .admin-content .workspace-layout>.tabs a{display:flex;align-items:center;gap:9px;border:0;border-radius:8px;padding:8px 10px;font:500 13px/1.4 var(--yotion-font);min-height:36px}
  .admin-content .workspace-layout>.tabs a svg{flex:none;width:17px;height:17px}
  .admin-content .workspace-layout>.tabs a[aria-current]{background:#dfece5;color:var(--yotion-green);font-weight:600}
  .admin-content .workspace-layout>.tabs a:hover{background:#e6ebe8}
  .admin-content .workspace-nav-group{margin-bottom:8px;gap:2px}
  .admin-content .workspace-nav-label{font:600 10px/1.4 var(--yotion-font);padding:8px 10px 4px}
  .admin-content :is(h1,h2,h3,p,label,button,input,select,textarea,summary){font-family:var(--yotion-font)}
  .admin-content :is(.button,.outline-button,.queue-link,button.primary,button[type=submit],.save-bar button){font-family:var(--yotion-font);font-size:13px;font-weight:600;line-height:1.4;border-radius:8px;min-height:36px}
  .admin-content :is(.button,button.primary,.save-bar button){background:var(--yotion-green);color:white;border:1px solid transparent}
  .admin-content :is(.outline-button,.queue-link){background:white;color:var(--yotion-green);border:1px solid var(--yotion-line)}
  @media(max-width:860px){.admin-shell{grid-template-columns:64px minmax(0,1fr)}}
  @media(max-width:650px){
    .admin-shell{display:block}.admin-shell .admin-sidebar{position:static;height:auto;overflow:visible;padding:.8rem 1rem;gap:.6rem;border-right:0;border-bottom:1px solid var(--yotion-line)}
    .admin-sidebar .admin-brand{padding:0;border:0}.admin-sidebar .admin-primary-nav{display:flex;flex-wrap:wrap}
    .admin-sidebar .admin-sign-out{margin:0;padding:0;border:0}
    .admin-topbar{padding-inline:1rem}.admin-shell .admin-content{padding:1.15rem 1rem 2rem}
  }
`;

export function adminShell(input: {
  title: string; section?: AdminSection; body: string; styles?: string; script?: string;
}) {
  const brand = '<a class="admin-brand" href="/admin"><img src="/yotion-icon.svg" width="36" height="36" alt=""><span>Yotion<small>Admin workspace</small></span></a>';
  const nav = navigation.map(item => `<a href="${item.href}" title="${item.label}" aria-label="${item.label}"${item.section === input.section ? ' aria-current="page"' : ""}>${adminIcon(item.icon)}<span class="admin-nav-label">${item.label}</span></a>`).join("");
  const content = input.section
    ? `<a class="admin-skip" href="#admin-main">Skip to content</a><header class="admin-topbar">${brand.replace("<small>Admin workspace</small>", "")}
      <form class="admin-sign-out" method="post" action="/admin/logout"><button type="submit">${adminIcon("signOut")} Sign out</button></form></header>
      <div class="admin-shell"><aside class="admin-sidebar"><nav class="admin-primary-nav" aria-label="Admin navigation">${nav}</nav></aside>
      <div class="admin-frame"><main class="admin-content admin-content--${input.section}" id="admin-main">${input.body}</main></div></div>`
    : `<main class="admin-access">${brand}<section class="admin-access-card">${input.body}</section></main>`;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
  <title>${escapeHtml(input.title)} | Yotion Admin</title><link rel="icon" type="image/svg+xml" href="/yotion-icon.svg">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"><style>${input.styles ?? ""}\n${shellStyles}</style></head><body class="yotion-admin">${content}${input.script ? `<script>${input.script}</script>` : ""}</body></html>`;
}
