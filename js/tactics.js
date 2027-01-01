// 作戦データは同じディレクトリの tactics.csv から取得する。
const TYPES=["すべて","戦術","ネタ","縛り","スペシャル指定","ブキ種指定"];
const MODES=["ガチエリア","ガチヤグラ","ガチホコバトル","ガチアサリ","ナワバリバトル"];
const CSV_COLUMNS=["id","rule","type","team_title","team_description",
  "role1","description1","role2","description2","role3","description3","role4","description4"];

// UTF-8 BOM、CRLF、引用符内のカンマ・改行・二重引用符に対応する。
function parseCSV(text){
  text=String(text).replace(/^\uFEFF/,"");
  const rows=[];let row=[],field="",quoted=false,closed=false;
  function endField(){row.push(field);field="";closed=false;}
  function endRow(){
    endField();
    if(!(row.length===1&&row[0].trim()===""))rows.push(row);
    row=[];
  }
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch==='"'){
        if(text[i+1]==='"'){field+='"';i++;}
        else{quoted=false;closed=true;}
      }else field+=ch;
      continue;
    }
    if(ch===','){endField();continue;}
    if(ch==='\r'||ch==='\n'){
      if(ch==='\r'&&text[i+1]==='\n')i++;
      endRow();continue;
    }
    if(closed)throw new Error("CSVの引用符の後に不正な文字があります。");
    if(ch==='"'){
      if(field!=="")throw new Error("CSVの引用符の位置が不正です。");
      quoted=true;continue;
    }
    field+=ch;
  }
  if(quoted)throw new Error("CSVの引用符が閉じていません。");
  if(field!==""||row.length||closed)endRow();
  return rows;
}
function readTactics(text){
  const rows=parseCSV(text);
  if(rows.length<2)throw new Error("作戦データがありません。");
  const headers=rows.shift().map(value=>value.trim());
  if(headers.length!==CSV_COLUMNS.length||new Set(headers).size!==headers.length||!CSV_COLUMNS.every(key=>headers.includes(key))){
    throw new Error("CSVの列名が仕様と一致しません。");
  }
  const result=Object.fromEntries(MODES.map(mode=>[mode,[]]));
  const ids=new Set();
  rows.forEach((row,i)=>{
    const number=i+2;
    if(row.length!==headers.length)throw new Error("CSV "+number+"行目の列数が不正です。");
    const record=Object.fromEntries(headers.map((key,index)=>[key,row[index].trim()]));
    if(CSV_COLUMNS.some(key=>!record[key]))throw new Error("CSV "+number+"行目に未入力項目があります。");
    if(!MODES.includes(record.rule))throw new Error("CSV "+number+"行目のルール名が不正です。");
    if(!TYPES.includes(record.type)||record.type==="すべて")throw new Error("CSV "+number+"行目の作戦タイプが不正です。");
    if(ids.has(record.id))throw new Error("CSV "+number+"行目のIDが重複しています。");
    ids.add(record.id);
    const roles=Array.from({length:4},(_,index)=>({name:record["role"+(index+1)],desc:record["description"+(index+1)]}));
    result[record.rule].push({id:record.id,type:record.type,title:record.team_title,mission:record.team_description,roles});
  });
  return result;
}
async function fetchTactics(){
  if(window.location.protocol==="file:")throw new Error("FILE_PROTOCOL");
  const url=new URL("./tactics.csv",document.baseURI);
  url.searchParams.set("v",String(Date.now()));
  const response=await fetch(url,{cache:"no-store"});
  if(!response.ok)throw new Error("tactics.csv HTTP "+response.status);
  return readTactics(await response.text());
}

export { TYPES, MODES, fetchTactics };
