export const LAYOUTS={standard:{width:950,height:470},wide:{width:1500,height:260},tall:{width:430,height:620}};
let pop=null;

export function syncPopout(message) {
  if (!pop || pop.closed) {
    pop = null;
    return;
  }
  try {
    const result = document.getElementById("result");
    const target = pop.document.getElementById("popResult");
    for (const attribute of ["aria-live", "aria-busy"]) {
      target.setAttribute(attribute, result.getAttribute(attribute));
    }
    target.innerHTML = result.innerHTML;
    const draw = document.getElementById("draw");
    const button = pop.document.getElementById("popDraw");
    button.disabled = draw.disabled;
    button.textContent = draw.textContent;
    button.setAttribute("aria-busy", draw.getAttribute("aria-busy"));
  }
  catch(_){pop=null;message("ポップアウトとの連携が切れました。もう一度開いてください。");}
}

export function openPopout(layout, draw, message) {
  try{
    if(pop&&!pop.closed){syncPopout(message);pop.focus();message("");return;}
    const dimensions=LAYOUTS[layout];
    pop=window.open("","splatSpecialTacticsResult","popup=yes,width="+dimensions.width+",height="+dimensions.height+",resizable=yes,scrollbars=yes");
    if(!pop){message("ポップアウトがブロックされました。ブラウザのポップアップ許可設定をご確認ください。");return;}

    const doc = pop.document;
    doc.documentElement.lang = "ja";
    doc.head.replaceChildren();
    doc.title = "特殊戦法｜抽選結果";
    doc.head.append(document.querySelector('meta[name="viewport"]').cloneNode());
    for (const file of ["style.css", "popout.css"]) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("../css/" + file, import.meta.url).href;
      doc.head.append(link);
    }
    const template = document.getElementById("popoutContent");
    doc.body.replaceChildren(doc.importNode(template.content, true));
    pop.document.getElementById("popDraw").addEventListener("click",draw);
    syncPopout(message);pop.focus();message("");
  }catch(_){message("ポップアウトを開けませんでした。ブラウザの設定をご確認ください。");pop=null;}
}
