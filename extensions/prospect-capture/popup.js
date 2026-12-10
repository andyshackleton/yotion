const byId=id=>document.getElementById(id);
const base="https://yotion.co.uk/admin/prospects";
function publicUrl(value){try{const u=new URL(value);if(!["http:","https:"].includes(u.protocol)||u.username||u.password||u.port)return "";u.hash="";u.search="";return u.href.length<=1000?u.href:"";}catch{return "";}}
function refresh(){byId("capture").disabled=!publicUrl(byId("source").value);}
chrome.tabs.query({active:true,currentWindow:true}).then(([tab])=>{
 const source=publicUrl(tab?.url??"");byId("source").value=source;
 if(source){const host=new URL(source).hostname;const search=/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(host);
 if(!search)byId("school").value=(tab.title??"").split(/\s+[|–—]\s+/)[0].slice(0,120);
 if(search){byId("source").value="";byId("status").textContent="Open the business's own public page or enter a permitted source URL.";}
 }else byId("status").textContent="Enter a public business source URL.";
 refresh();
}).catch(()=>{byId("status").textContent="Enter a public business source URL.";refresh();});
byId("source").addEventListener("input",refresh);
byId("directory").addEventListener("click",()=>chrome.tabs.create({url:base}));
byId("capture").addEventListener("click",()=>{
 const source=publicUrl(byId("source").value);if(!source)return;
 const url=new URL(base+"/capture");url.searchParams.set("source",source);
 // Only the public source URL is sent in the query; draft fields stay in the fragment.
 url.hash=new URLSearchParams({school:byId("school").value.trim(),locality:byId("locality").value.trim()}).toString();
 chrome.tabs.create({url:url.href});
});
