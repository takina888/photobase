
const LS_USER='photobase_user_v01';
const LS_PHOTOS='photobase_photos_v01';
const LS_SETTINGS='photobase_settings_v01';
const app=document.getElementById('app');
const cameraInput=document.getElementById('cameraInput');
const albumInput=document.getElementById('albumInput');

let state={screen:'home', preset:null, selected:null, search:''};

const getUser=()=>JSON.parse(localStorage.getItem(LS_USER)||'null');
const setUser=u=>localStorage.setItem(LS_USER, JSON.stringify(u));
const getPhotos=()=>JSON.parse(localStorage.getItem(LS_PHOTOS)||'[]');
const setPhotos=p=>localStorage.setItem(LS_PHOTOS, JSON.stringify(p));
const getSettings=()=>JSON.parse(localStorage.getItem(LS_SETTINGS)||'{"phoneSave":false,"phoneSize":"standard"}');
const setSettings=s=>localStorage.setItem(LS_SETTINGS, JSON.stringify(s));

function header(title='PhotoBase'){
  return `<header><div class="row space"><h1>${title}</h1><button class="small secondary" onclick="render('home')">更新</button></div></header>`;
}
function nav(){
  return `<div class="bottomNav">
    <button onclick="render('home')">ホーム</button>
    <button onclick="render('list')">一覧</button>
    <button onclick="render('search')">探す</button>
    <button onclick="render('settings')">設定</button>
  </div>`;
}
function render(screen){
  if(screen) state.screen=screen;
  if(!getUser()) return renderSetup();
  if(state.screen==='home') return renderHome();
  if(state.screen==='preset') return renderPreset();
  if(state.screen==='list') return renderList();
  if(state.screen==='search') return renderSearch();
  if(state.screen==='detail') return renderDetail();
  if(state.screen==='settings') return renderSettings();
  if(state.screen==='admin') return renderAdmin();
}
function renderSetup(){
  app.innerHTML=header('PhotoBase')+`<main>
    <div class="card">
      <h2>初回登録</h2>
      <label>表示名</label><input id="name" placeholder="例：NAITO">
      <label>部署</label><input id="dept" placeholder="例：サービス">
      <label>8桁パスワード</label><input id="pass" inputmode="numeric" maxlength="8" placeholder="数字8桁">
      <label><input id="phoneSave" type="checkbox" style="width:auto"> スマホにも保存する</label>
      <div id="sizeBox">
        <label>スマホ保存サイズ</label>
        <select id="phoneSize">
          <option value="original">オリジナル 4032×3024 約4.8MB/枚</option>
          <option value="standard" selected>標準 1920×1440 約0.8MB/枚</option>
          <option value="light">軽量 1280×960 約0.3MB/枚</option>
        </select>
        <p class="notice">空き容量と推定保存可能枚数は実装時に端末情報から表示。</p>
      </div>
      <button onclick="saveSetup()">開始</button>
    </div>
  </main>`;
}
function saveSetup(){
  const name=document.getElementById('name').value.trim();
  const dept=document.getElementById('dept').value.trim();
  const pass=document.getElementById('pass').value.trim();
  if(!name||!dept||!/^\d{8}$/.test(pass)){alert('表示名・部署・8桁数字パスワードを入力してください');return;}
  setUser({name,dept,pass});
  setSettings({phoneSave:document.getElementById('phoneSave').checked, phoneSize:document.getElementById('phoneSize').value});
  render('home');
}
function renderHome(){
  const photos=getPhotos().filter(p=>p.user===getUser().name).slice(-6).reverse();
  app.innerHTML=header()+`<main>
    <div class="grid2">
      <button onclick="render('preset')">📷 事前記入して撮る</button>
      <button onclick="quickCamera()">⚡ すぐに撮る</button>
      <button class="secondary" onclick="albumInput.click()">🖼️ 写真を追加</button>
      <button class="secondary" onclick="render('search')">🔍 写真を探す</button>
    </div>
    <h2>最近の写真</h2>
    <div class="thumbGrid">${photos.map(photoCard).join('')}</div>
    <button class="secondary" style="margin-top:10px;width:100%" onclick="render('list')">すべて見る</button>
    <div class="card"><div class="notice">未送信の写真 0 件</div></div>
    <div class="card"><div class="notice">お知らせ：新しい写真追加通知はここに表示。</div></div>
  </main>${nav()}`;
}
function renderPreset(){
  app.innerHTML=header('事前記入して撮る')+`<main><div class="card">
    ${fieldsHtml()}
    <button onclick="presetCamera()">撮影へ</button>
  </div></main>${nav()}`;
}
function fieldsHtml(p={}){
  return `<label>国</label><input id="country" list="countryList" value="${p.country||''}">
  <datalist id="countryList"><option>台湾</option><option>日本</option><option>中国</option><option>ベトナム</option><option>韓国</option><option>タイ</option></datalist>
  <label>現場</label><input id="site" value="${p.site||''}" placeholder="例：聯華食品 中壢工場">
  <label>対象</label><input id="target" value="${p.target||''}" placeholder="例：送米ホッパー">
  <label>メモ</label><textarea id="memo" placeholder="例：センサー交換前">${p.memo||''}</textarea>`;
}
function presetCamera(){
  state.preset={
    country:document.getElementById('country').value.trim(),
    site:document.getElementById('site').value.trim(),
    target:document.getElementById('target').value.trim(),
    memo:document.getElementById('memo').value.trim()
  };
  cameraInput.click();
}
function quickCamera(){state.preset={country:'',site:'',target:'',memo:''}; cameraInput.click();}
cameraInput.addEventListener('change', e=>handleFiles(e.target.files, state.preset||{}));
albumInput.addEventListener('change', e=>handleFiles(e.target.files, {}));
function handleFiles(files, meta){
  [...files].forEach(file=>{
    const reader=new FileReader();
    reader.onload=()=>{
      const photos=getPhotos();
      photos.push({
        id:Date.now()+Math.random().toString(16).slice(2),
        data:reader.result, user:getUser().name, dept:getUser().dept,
        country:meta.country||'', site:meta.site||'', target:meta.target||'', memo:meta.memo||'',
        takenAt:new Date().toISOString(), registeredAt:new Date().toISOString(), deleted:false
      });
      setPhotos(photos);
      render('list');
    };
    reader.readAsDataURL(file);
  });
}
function photoCard(p){
  return `<div class="thumb" onclick="openDetail('${p.id}')"><img src="${p.data}"></div>`;
}
function visiblePhotos(){
  return getPhotos().filter(p=>!p.deleted);
}
function renderList(){
  const photos=visiblePhotos().filter(p=>p.user===getUser().name).reverse();
  app.innerHTML=header('写真一覧')+`<main><div class="thumbGrid">${photos.map(photoCard).join('')}</div></main>${nav()}`;
}
function renderSearch(){
  const q=(state.search||'').toLowerCase();
  const photos=visiblePhotos().filter(p=>!q || [p.country,p.site,p.target,p.memo,p.user,p.dept].join(' ').toLowerCase().includes(q)).reverse();
  app.innerHTML=header('写真を探す')+`<main>
    <input placeholder="国・現場・対象・メモ・撮影者・部署で検索" value="${state.search||''}" oninput="state.search=this.value;render('search')">
    <div class="thumbGrid" style="margin-top:12px">${photos.map(photoCard).join('')}</div>
  </main>${nav()}`;
}
function openDetail(id){state.selected=id; render('detail');}
function renderDetail(){
  const p=getPhotos().find(x=>x.id===state.selected);
  if(!p)return render('home');
  app.innerHTML=header('写真詳細')+`<main>
    <div class="photoView"><img src="${p.data}"></div>
    <div class="card">
      ${fieldsHtml(p)}
      <p class="meta">撮影者：${p.user} / 部署：${p.dept}<br>撮影日時：${new Date(p.takenAt).toLocaleString()}<br>登録日時：${new Date(p.registeredAt).toLocaleString()}</p>
      <div class="grid2">
        <button onclick="saveDetail('${p.id}')">保存</button>
        <button class="secondary" onclick="sharePhoto('${p.id}')">共有</button>
        <button class="secondary" onclick="makePdfStub()">PDF</button>
        <button class="danger" onclick="deletePhoto('${p.id}')">削除</button>
      </div>
    </div>
  </main>${nav()}`;
}
function saveDetail(id){
  const photos=getPhotos(); const p=photos.find(x=>x.id===id);
  p.country=document.getElementById('country').value.trim();
  p.site=document.getElementById('site').value.trim();
  p.target=document.getElementById('target').value.trim();
  p.memo=document.getElementById('memo').value.trim();
  setPhotos(photos); alert('保存しました');
}
function deletePhoto(id){
  if(!confirm('削除しますか？30日間は復元対象です。'))return;
  const photos=getPhotos(); const p=photos.find(x=>x.id===id);
  p.deleted=true; p.deletedAt=new Date().toISOString();
  setPhotos(photos); render('list');
}
async function sharePhoto(id){
  const p=getPhotos().find(x=>x.id===id);
  if(navigator.share){ await navigator.share({title:'PhotoBase', text:[p.country,p.site,p.target,p.memo].filter(Boolean).join(' / ')}); }
  else alert('この端末ではOS共有に未対応です');
}
function makePdfStub(){ alert('PDF出力は次版で実装します（1枚/4枚/9枚）。');}
function renderSettings(){
  const s=getSettings(), u=getUser();
  app.innerHTML=header('設定')+`<main><div class="card">
    <label>表示名</label><input id="name" value="${u.name}">
    <label>部署</label><input id="dept" value="${u.dept}">
    <label><input id="phoneSave" type="checkbox" style="width:auto" ${s.phoneSave?'checked':''}> スマホにも保存する</label>
    <label>スマホ保存サイズ</label><select id="phoneSize">
      <option value="original" ${s.phoneSize==='original'?'selected':''}>オリジナル 4032×3024 約4.8MB/枚</option>
      <option value="standard" ${s.phoneSize==='standard'?'selected':''}>標準 1920×1440 約0.8MB/枚</option>
      <option value="light" ${s.phoneSize==='light'?'selected':''}>軽量 1280×960 約0.3MB/枚</option>
    </select>
    <button onclick="saveSettings()">保存</button>
  </div>
  <div class="card"><button class="secondary" onclick="render('admin')">管理</button></div>
  </main>${nav()}`;
}
function saveSettings(){
  const u=getUser(); u.name=document.getElementById('name').value.trim(); u.dept=document.getElementById('dept').value.trim(); setUser(u);
  setSettings({phoneSave:document.getElementById('phoneSave').checked, phoneSize:document.getElementById('phoneSize').value});
  alert('保存しました');
}
function renderAdmin(){
  const pass=prompt('管理者パスワードを入力');
  if(pass!==getUser().pass){alert('パスワードが違います'); return render('settings');}
  const photos=getPhotos();
  app.innerHTML=header('管理')+`<main>
    <div class="card">
      <h2>ストレージ</h2>
      <p>保存写真数：${photos.length} 枚</p>
      <p>削除済み：${photos.filter(p=>p.deleted).length} 枚</p>
      <p class="notice">Drive使用量・残容量・満杯予測はGoogle Drive連携時に実装。</p>
    </div>
    <div class="card">
      <h2>表記ゆれ整理</h2>
      <p class="notice">国・現場・対象の統合機能は次版で実装。</p>
    </div>
  </main>${nav()}`;
}
render();
