import { TYPES, MODES, fetchTactics } from "./tactics.js?v=3";
import { pickDraw, animateDraw } from "./draw.js";
import { LAYOUTS, openPopout, syncPopout } from "./popout.js";

let DATA=Object.fromEntries(MODES.map(mode=>[mode,[]]));
let dataState="loading";
let dataError="";

const STORAGE_KEY="splat-special-tactics-v1";
let state={mode:MODES[0],filter:"すべて",layout:"standard",names:["","","",""],draw:null};
let rolling=false, preview=null;
function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
    if(!saved||typeof saved!=="object")return;
    if(MODES.includes(saved.mode))state.mode=saved.mode;
    if(TYPES.includes(saved.filter))state.filter=saved.filter;
    else if(["スペシャル指定","ブキ種指定"].includes(saved.filter))state.filter="ブキ指定";
    if(Object.keys(LAYOUTS).includes(saved.layout))state.layout=saved.layout;
    if(Array.isArray(saved.names))state.names=Array.from({length:4},(_,i)=>typeof saved.names[i]==="string"?saved.names[i].slice(0,24):"");
    const item=DATA[state.mode].find(t=>t.id===saved.draw?.id);
    const order=saved.draw?.order;
    if(item&&Array.isArray(order)&&order.length===4&&[...order].sort().join(",")==="0,1,2,3")state.draw={id:item.id,order};
  }catch(_){}
}
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch(_){}}
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const nameFor=i=>state.names[i].trim()||String(i+1);
const pool=()=>DATA[state.mode].filter(s=>state.filter==="すべて"||s.type===state.filter);
const current=()=>state.draw?DATA[state.mode].find(s=>s.id===state.draw.id):null;
const activeDraw=()=>rolling?preview:state.draw;
function message(s){$("status").textContent=s;}
function makeControls(){
  for(const mode of MODES){
    const btn=document.createElement("button");btn.type="button";btn.className="mode-btn";btn.textContent=mode;btn.dataset.mode=mode;
    btn.onclick=()=>{if(rolling||state.mode===mode)return;state.mode=mode;state.draw=null;persist();message("");update();};$("modes").append(btn);
  }
  for(const filter of TYPES){
    const btn=document.createElement("button");btn.type="button";btn.className="filter-btn";btn.textContent=filter;btn.dataset.filter=filter;
    btn.onclick=()=>{if(rolling)return;state.filter=filter;persist();message("");updateControls();};$("filters").append(btn);
  }
  state.names.forEach((name,i)=>{
    const label=document.createElement("label");label.className="name-row";
    const slot=document.createElement("span");slot.className="slot";slot.textContent=i+1;
    const input=document.createElement("input");input.type="text";input.maxLength=24;input.placeholder="メンバー "+(i+1);input.value=name;input.setAttribute("aria-label","メンバー"+(i+1)+"の名前");
    input.addEventListener("input",()=>{if(rolling)return;state.names[i]=input.value;persist();render();});
    label.append(slot,input);$("names").append(label);
  });
}
function updateControls(){
  document.querySelectorAll("[data-mode]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.mode===state.mode));b.disabled=rolling||dataState!=="ready";});
  document.querySelectorAll("[data-filter]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.filter===state.filter));b.disabled=rolling||dataState!=="ready";});
  document.querySelectorAll("#names input").forEach(input=>input.disabled=rolling||dataState!=="ready");
  $("layout").value=state.layout;
  $("poolCount").textContent=dataState==="ready"?"抽選対象："+pool().length+"作戦":dataState==="loading"?"作戦データを読み込み中…":"作戦データを読み込めませんでした";
  updateDrawButton($("draw"));
  $("layout").disabled=dataState!=="ready";
  $("popout").disabled=dataState!=="ready";
}
function updateDrawButton(button){
  button.disabled=dataState!=="ready"||rolling||!pool().length;
  button.setAttribute("aria-busy",String(rolling));
  button.textContent=dataState==="loading"?"読み込み中…":rolling?"抽選中…":state.draw?"作戦を再抽選":"作戦を抽選";
}
function resultHTML(settled=false){
  if(dataState==="loading")return '<div class="empty"><div><strong>作戦データを読み込み中…</strong></div></div>';
  if(dataState==="error")return '<div class="empty"><div><strong>作戦データを読み込めませんでした</strong><span>'+esc(dataError)+'</span></div></div>';
  const active=activeDraw();
  const item=active?DATA[state.mode].find(s=>s.id===active.id):null;
  if(!item)return '<div class="empty"><div><strong>作戦を抽選してください</strong><span>ルールと作戦タイプを選択して抽選できます。</span></div></div>';
  // 保存済みの order はメンバーごとの役割番号。役割順に当選メンバーを表示する。
  const roles=item.roles.map((role,roleIndex)=>{
    const i=active.order.indexOf(roleIndex);
    return '<article class="role-card"><div class="role-head">'+(state.names[i].trim()?'<span class="role-number">'+(i+1)+'</span>':'')+'<span class="role-name">'+esc(nameFor(i))+'</span></div><h3>'+esc(role.name)+'</h3><p>'+(rolling?'&nbsp;':esc(role.desc))+'</p></article>';
  }).join("");
  return '<div class="result-content layout-'+state.layout+(rolling?' rolling':settled?' settled':'')+'"><section class="team-card"><div class="team-meta"><span class="team-label">チーム作戦</span><span class="tag">'+esc(state.mode)+'</span><span class="tag tag-kind">'+esc(item.type)+'</span>'+(rolling?'<span class="roll-mark">抽選中</span>':'')+'</div><h2>'+esc(item.title)+'</h2><p>'+(rolling?'&nbsp;':esc(item.mission))+'</p></section><div class="roles">'+roles+'</div></div>';
}
function render(settled=false){
  const result=$("result");
  result.setAttribute("aria-live",rolling?"off":"polite");
  result.setAttribute("aria-busy",String(rolling));
  result.innerHTML=resultHTML(settled);
  syncPopout(message);
}
function update(){updateControls();render();}
function draw(){
  if(rolling||dataState!=="ready")return;
  const options=pool();if(!options.length){message("選択できる作戦がありません。");return;}
  const finalDraw = pickDraw(options, state.draw?.id);
  function finish(){
    rolling=false;preview=null;state.draw=finalDraw;
    persist();updateControls();render(true);
  }
  message("");
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;}
  rolling=true;
  updateControls();
  animateDraw(options, finalDraw.id, candidate => {
    preview = candidate;
    render();
  }, finish);
}
async function start(){
  update();
  try{
    DATA=await fetchTactics();
    dataState="ready";
  }catch(error){
    dataState="error";
    dataError=error.message==="FILE_PROTOCOL"?"GitHub Pagesで公開したページから開いてください。":"時間をおいてページを再読み込みしてください。";
    console.error("作戦CSVの読み込みに失敗しました",error);
  }
  load();makeControls();update();
}
$("draw").addEventListener("click",draw);
$("layout").addEventListener("change",()=>{
  if(dataState!=="ready")return;
  const next=$("layout").value;
  if(!Object.keys(LAYOUTS).includes(next))return;
  state.layout=next;persist();render();
});
$("popout").addEventListener("click", () => openPopout(state.layout, draw, message));
start();
