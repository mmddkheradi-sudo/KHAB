(()=>{
'use strict';
const $=s=>document.querySelector(s);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLocaleLowerCase('fa').replace(/[يى]/g,'ی').replace(/ك/g,'ک').trim();
let brands=[], currentBrand=null, currentModel='', activeTab='options';
const systems=[
['engine','موتور و احتراق','بلوک، سرسیلندر، پیستون، سوپاپ، میل‌لنگ، میل‌بادامک، زمان‌بندی و احتراق'],
['transmission','گیربکس و انتقال قدرت','گیربکس دستی، اتوماتیک، CVT، DCT، کلاچ، مبدل گشتاور و دیفرانسیل'],
['fuel','سوخت‌رسانی و هوارسانی','باک، پمپ، فیلتر، ریل سوخت، انژکتور، دریچه گاز، توربو و فیلتر هوا'],
['cooling','خنک‌کاری و روان‌کاری','رادیاتور، واترپمپ، ترموستات، فن، اویل‌پمپ، فیلتر و مدار روغن'],
['brakes','ترمز و پایداری','بوستر، پمپ ترمز، کالیپر، لنت، دیسک، ABS، EBD و ESC'],
['suspension','تعلیق، فرمان و چرخ','کمک‌فنر، فنر، طبق، سیبک، بوش، جعبه‌فرمان، پلوس و توپی'],
['electrical','برق و شارژ','باتری ۱۲ ولت، دینام، استارت، فیوز، رله، سیم‌کشی و اتصالات'],
['ecu','کامپیوترها و شبکه خودرو','ECU، TCU، BCM، شبکه CAN، OBD-II، کد خطا و داده زنده'],
['exhaust','اگزوز و آلایندگی','منیفولد، کاتالیزور، سنسور اکسیژن، EGR، DPF و صداخفه‌کن'],
['climate','تهویه و کابین','کمپرسور کولر، کندانسور، اواپراتور، بخاری و فیلتر کابین'],
['body','بدنه و ایمنی','شاسی، بدنه، ایربگ، کمربند، سنسور پارک و دوربین'],
['adas','کمک‌راننده و ایمنی فعال','ترمز اضطراری، هشدار نقطه کور، کروز تطبیقی و حفظ مسیر؛ بسته به تیپ'],
['hybrid','سامانه هیبرید','باتری کششی، موتور-ژنراتور، اینورتر، مبدل DC-DC و بازیابی انرژی'],
['phev','سامانه پلاگین‌هیبرید','شارژر داخلی، درگاه شارژ، باتری بزرگ‌تر و مدیریت دو منبع نیرو'],
['bev','سامانه تمام‌برقی','باتری کششی، موتور برقی، اینورتر، شارژ AC/DC و مدیریت حرارتی'],
['thermal','مدیریت حرارتی باتری','خنک‌کاری و گرم‌کردن باتری، پمپ‌ها، مبدل‌ها و کنترل دما'],
['steering','فرمان و زوایای چرخ','فرمان برقی/هیدرولیکی، میزان فرمان، سنسور زاویه و کالیبراسیون'],
['wheels','چرخ و تایر','سایز تایر، فشار، TPMS، رینگ، بالانس و الگوی سایش']
];
const parts=[
['ECU','واحد کنترل موتور','برق و الکترونیک','مدیریت پاشش سوخت و جرقه؛ عیب‌یابی باید با داده و نقشه همان خودرو انجام شود.'],
['TCU','واحد کنترل گیربکس','انتقال قدرت','مدیریت تعویض دنده و منطق عملکرد گیربکس.'],
['MAF','سنسور جریان هوا','موتور','اندازه‌گیری جرم هوای ورودی موتور.'],
['MAP','سنسور فشار منیفولد','موتور','اندازه‌گیری فشار هوای منیفولد ورودی.'],
['O2','سنسور اکسیژن','اگزوز','پایش اکسیژن گاز خروجی برای کنترل مخلوط سوخت و هوا.'],
['TPS','سنسور موقعیت دریچه گاز','سوخت‌رسانی','گزارش موقعیت دریچه گاز به واحد کنترل.'],
['CKP','سنسور موقعیت میل‌لنگ','موتور','گزارش موقعیت و سرعت میل‌لنگ.'],
['CMP','سنسور موقعیت میل‌بادامک','موتور','کمک به تشخیص فاز و زمان‌بندی موتور.'],
['ABS','سامانه ترمز ضدقفل','ترمز','کمک به جلوگیری از قفل‌شدن چرخ‌ها هنگام ترمزگیری.'],
['alternator','دینام','برق','تأمین برق شبکه خودرو و شارژ باتری ۱۲ ولت.'],
['starter','موتور استارت','برق','چرخاندن موتور برای شروع به کار.'],
['radiator','رادیاتور','خنک‌کاری','انتقال گرمای مایع خنک‌کننده به محیط.'],
['thermostat','ترموستات','خنک‌کاری','تنظیم مسیر گردش مایع بر اساس دما.'],
['water-pump','واترپمپ','خنک‌کاری','گردش مایع خنک‌کننده در مدار.'],
['turbo','توربوشارژر','موتور','افزایش هوای ورودی با استفاده از انرژی گاز خروجی.'],
['injector','انژکتور','سوخت‌رسانی','پاشش کنترل‌شده سوخت.'],
['clutch','کلاچ','انتقال قدرت','اتصال و قطع انتقال گشتاور موتور به گیربکس.'],
['differential','دیفرانسیل','انتقال قدرت','امکان اختلاف سرعت چرخ‌های محرک در پیچ.'],
['shock','کمک‌فنر','تعلیق','کنترل نوسان بدنه و تماس چرخ با سطح.'],
['catalyst','کاتالیزور','اگزوز','کاهش بخشی از آلاینده‌های خروجی.'],
['inverter','اینورتر کششی','هیبرید و برقی','مدیریت تبدیل و کنترل توان میان باتری و موتور برقی.'],
['dc-dc','مبدل DC-DC','هیبرید و برقی','تبدیل ولتاژ باتری کششی برای شبکه کم‌ولتاژ.'],
['bms','مدیریت باتری BMS','هیبرید و برقی','پایش دما، ولتاژ و وضعیت باتری کششی.'],
['traction-battery','باتری کششی','هیبرید و برقی','ذخیره انرژی موردنیاز سامانه محرکه برقی.'],
['onboard-charger','شارژر داخلی OBC','هیبرید و برقی','تبدیل برق AC ورودی برای شارژ باتری خودروهای شارژی.'],
['motor-generator','موتور-ژنراتور','هیبرید و برقی','تولید نیروی محرکه یا بازیابی انرژی، بسته به معماری خودرو.'],
['e-compressor','کمپرسور برقی کولر','تهویه','تأمین سرمایش مستقل از تسمه موتور در برخی خودروهای برقی و هیبریدی.'],
['fuel-pump','پمپ بنزین','سوخت‌رسانی','تأمین سوخت با فشار موردنیاز سامانه.'],
['oil-filter','فیلتر روغن','موتور','جداکردن آلودگی از روغن موتور.'],
['air-filter','فیلتر هوا','موتور','کاهش ورود گردوغبار به موتور.'],
['cabin-filter','فیلتر کابین','تهویه','تصفیه هوای ورودی به کابین.'],
['spark-plug','شمع موتور','موتور','ایجاد جرقه در موتورهای بنزینی.'],
['ignition-coil','کویل','موتور','تأمین ولتاژ موردنیاز جرقه شمع.'],
['brake-pad','لنت ترمز','ترمز','ایجاد اصطکاک کنترل‌شده با دیسک ترمز.'],
['brake-disc','دیسک ترمز','ترمز','سطح اصطکاک لنت و دفع بخشی از گرمای ترمز.'],
['wheel-bearing','بلبرینگ چرخ','تعلیق','پشتیبانی از چرخش روان مجموعه چرخ.'],
['control-arm','طبق','تعلیق','اتصال و هدایت موقعیت چرخ نسبت به بدنه.'],
['tie-rod','سیبک فرمان','فرمان','انتقال حرکت مجموعه فرمان به چرخ‌ها.'],
['evap','شیر برقی کنیستر','آلایندگی','کنترل بخار سوخت در سامانه EVAP.'],
['egr','شیر EGR','آلایندگی','مدیریت بخشی از گاز بازچرخانی‌شده اگزوز.']
];
const repairs=[
['oil','تعویض روغن و فیلتر','سرویس','انتخاب روغن باید با کد موتور و استاندارد سازنده تطبیق داده شود.','https://www.youtube.com/results?search_query=آموزش+تعویض+روغن+موتور'],
['brakes','شناخت سیستم ترمز','ترمز','نشانه‌های هشدار ترمز و اجزای اصلی؛ تعمیرات ایمنی باید به متخصص سپرده شود.','https://www.youtube.com/results?search_query=آموزش+سیستم+ترمز+خودرو'],
['diagnostic','آشنایی با دیاگ و کد خطا','برق و دیاگ','کد خطا سرنخ تشخیصی است و به‌تنهایی قطعه معیوب را مشخص نمی‌کند.','https://www.youtube.com/results?search_query=آموزش+دیاگ+خودرو'],
['battery','شناخت باتری و شارژ','برق و دیاگ','تفاوت باتری ۱۲ ولت و باتری کششی در خودروهای برقی و هیبریدی.','https://www.youtube.com/results?search_query=آموزش+باتری+خودرو'],
['cooling','آشنایی با خنک‌کاری','موتور','اجزای مدار خنک‌کاری و نشانه‌های دمای غیرعادی.','https://www.youtube.com/results?search_query=سیستم+خنک+کاری+موتور'],
['hybrid','آشنایی با معماری هیبرید','هیبرید و برقی','تفاوت HEV، PHEV و سامانه‌های سری، موازی و ترکیبی.','https://www.youtube.com/results?search_query=آموزش+سیستم+هیبرید+خودرو'],
['ev','آشنایی با خودرو برقی','هیبرید و برقی','معرفی باتری کششی، اینورتر، موتور برقی و شارژ.','https://www.youtube.com/results?search_query=آموزش+خودرو+برقی'],
['tires','شناخت تایر و فشار باد','شاسی','سایز، شاخص بار و سرعت و پایش فشار تایر.','https://www.youtube.com/results?search_query=آموزش+تایر+خودرو']
];
const iconMap=['⚙','⇄','⛽','🌡','⛨','↗','⚡','▣','♨','❄','🚘','🔋'];
function renderBrands(){
 const rail=$('#brandRail');rail.innerHTML=brands.map(b=>`<button class="brand-choice ${currentBrand?.id===b.id?'selected':''}" data-brand="${safe(b.id)}"><span>${safe(b.name_en)}</span><small>${safe(b.name_fa)}</small></button>`).join('');
 rail.querySelectorAll('[data-brand]').forEach(btn=>btn.onclick=()=>selectBrand(brands.find(b=>b.id===btn.dataset.brand)));
}
function renderModels(q=''){
 const grid=$('#modelGrid'); if(!currentBrand){grid.innerHTML='<div class="empty">برای دیدن مدل‌ها، یکی از برندهای فهرست‌شده را انتخاب کن. همه برندها در ستون کناری قرار دارند.</div>';return;}
 const rows=(currentBrand.models||[]).filter(m=>norm(m).includes(norm(q)));
 grid.innerHTML=rows.map(m=>`<button class="model-card ${m===currentModel?'selected':''}" data-model="${safe(m)}"><b>${safe(m)}</b><small>${safe(currentBrand.name_en)}</small></button>`).join('')||'<div class="empty">مدلی پیدا نشد.</div>';
 grid.querySelectorAll('[data-model]').forEach(btn=>btn.onclick=()=>selectModel(btn.dataset.model));
}
function selectBrand(b){
 if(!b)return;currentBrand=b;currentModel=(b.models||[])[0]||'';renderBrands();$('#modelBrandTitle').textContent='مدل‌های '+b.name_fa+' ('+b.name_en+')';$('#brandOfficialLink').href=b.website||'#';$('#brandLogoLarge').onerror=()=>{const im=$('#brandLogoLarge');im.onerror=null;im.src=b.logo_local||'images/cars-placeholder.svg';};$('#brandLogoLarge').src=b.logo_remote||b.logo_local||'images/cars-placeholder.svg';$('#brandLogoLarge').alt='نشان '+b.name_en;$('#modelSearch').value='';renderModels();$('#selectedModel h3').textContent=currentModel?b.name_fa+' '+currentModel:'یک مدل را انتخاب کن';$('#selectedModel p').textContent='اطلاعات و امکانات این مدل ممکن است با سال ساخت، تیپ، موتور و بازار عرضه تفاوت داشته باشد.';renderTab();renderSystems();
}
function selectModel(m){currentModel=m;renderModels($('#modelSearch').value);$('#selectedModel h3').textContent=currentBrand.name_fa+' '+m;$('#selectedModel p').textContent='اطلاعات و امکانات این مدل ممکن است با سال ساخت، تیپ، موتور و بازار عرضه تفاوت داشته باشد.';renderTab();renderSystems();}
function renderTab(){
 const box=$('#modelTabContent');if(!currentBrand)return;
 const name=currentBrand.name_fa+' '+currentModel;
 if(activeTab==='options')box.innerHTML=`<b>امکانات قابل بررسی برای ${safe(name)}</b><p>امکانات دقیق به سال، تیپ و بازار بستگی دارد. این فهرست دسته‌های رایج است، نه تأیید تجهیزات تمام نسخه‌ها.</p><ul><li>ایمنی: ABS، ESC، ایربگ و کمک حرکت در سربالایی</li><li>رفاهی: تهویه، گرم‌کن صندلی، سانروف و ورود بدون کلید</li><li>رسانه: نمایشگر، دوربین، اتصال تلفن و سیستم صوتی</li><li>کمک‌راننده: کروز کنترل، هشدار نقطه کور و حفظ مسیر</li></ul><a href="${safe(currentBrand.website||'#')}" target="_blank" rel="noopener">وب‌سایت رسمی سازنده ↗</a>`;
 else if(activeTab==='systems')box.innerHTML=`<b>سیستم‌های اصلی ${safe(name)}</b><p>برای آشنایی با هر سامانه، یکی از بخش‌های زیر را انتخاب کن. مشخصات اختصاصی باید با نسخه واقعی خودرو تطبیق داده شود.</p><ul>${systems.map(s=>`<li><a href="#systems">${safe(s[1])}</a> — ${safe(s[2])}</li>`).join('')}</ul>`;
 else if(activeTab==='repairs')box.innerHTML=`<b>آموزش‌های مرتبط با ${safe(name)}</b><p>آموزش‌های عمومی زیر برای شناخت سامانه‌ها هستند؛ مراحل عملی تعمیر به راهنمای معتبر همان مدل نیاز دارد.</p><ul>${repairs.map(r=>`<li><a target="_blank" rel="noopener" href="${r[4]}">${safe(r[1])}</a> — ${safe(r[3])}</li>`).join('')}</ul>`;
 else box.innerHTML=`<b>دفترچه و اطلاعات ${safe(name)}</b><p>از درگاه رسمی سازنده، مدل و سال خودرو را انتخاب کن. دفترچه مالک با راهنمای تعمیرگاهی کامل یکسان نیست.</p><a href="${safe(currentBrand.website||'#')}" target="_blank" rel="noopener">وب‌سایت رسمی ${safe(currentBrand.name_en)} ↗</a>`;
}
function renderSystems(){
 const title=$('#systems .section-head h2'),desc=$('#systems .section-head p');
 const model=(currentModel||'').toLowerCase(),brand=(currentBrand?.id||'').toLowerCase();
 const ev=/\b(ev|electric|bev|taycan|seal|dolphin|atto|eqa|eqb|eqe|eqs|ioniq 5|ioniq 6|bZ4X|e30x)\b/i.test(model)||['tesla'].includes(brand);
 const hybrid=/(hev|phev|hybrid|e\+|prime|prius|niro)/i.test(model);
 const type=ev?'تمام‌برقی':hybrid?'هیبریدی / پلاگین‌هیبریدی':'بنزینی / دیزلی';
 if(title)title.textContent=currentBrand?`سیستم‌های فنی ${currentBrand.name_fa} ${currentModel||''}`.trim():'سیستم‌های اصلی خودرو';
 if(desc)desc.textContent=currentBrand?`نمای کلی سامانه‌های مهم برای ${currentBrand.name_fa} ${currentModel||''}؛ جزئیات نهایی به سال ساخت و تیپ بستگی دارد.`:'از موتور و گیربکس تا سامانه‌های هیبریدی، برقی و کمک‌راننده.';
 const ids=ev?['bev','thermal','electrical','ecu','brakes','suspension','climate','body','adas','steering','wheels']:hybrid?['engine','transmission','fuel','cooling','brakes','electrical','ecu','hybrid','phev','thermal','climate','suspension','adas','steering','wheels']:['engine','transmission','fuel','cooling','brakes','suspension','electrical','ecu','exhaust','climate','body','adas','steering','wheels'];
 const rows=systems.filter(s=>ids.includes(s[0]));
 $('#systemGrid').innerHTML=rows.map((s,i)=>`<article class="system-card"><div class="symbol">${iconMap[i%iconMap.length]}</div><h3>${safe(s[1])}</h3><p>${safe(s[2])}</p><div class="system-detail">این سامانه در خودروهای ${safe(type)} بررسی می‌شود. جزئیات، قطعات و روش سرویس با کد موتور، تیپ و سال ساخت تفاوت دارد. در خودروهای هیبریدی و برقی، مدار ولتاژبالا فقط برای تکنسین آموزش‌دیده است.</div><small>برای توضیحات بیشتر کلیک کن +</small></article>`).join('');
 document.querySelectorAll('.system-card').forEach(c=>c.onclick=()=>c.classList.toggle('open'));
}
function renderParts(){
 const q=norm($('#partSearch').value),cat=$('#partCategory').value;
 const rows=parts.filter(p=>(cat==='همه'||p[2]===cat)&&norm(p.join(' ')).includes(q));
 $('#partsGrid').innerHTML=rows.map(p=>`<article class="part-card"><span>${safe(p[2])}</span><h3>${safe(p[1])} <small>(${safe(p[0])})</small></h3><p>${safe(p[3])}</p></article>`).join('')||'<div class="empty">قطعه‌ای با این عبارت پیدا نشد.</div>';
}
function renderRepairs(filter='همه'){
 const rows=repairs.filter(r=>filter==='همه'||r[2]===filter);
 $('#repairGrid').innerHTML=rows.map(r=>`<article class="repair-card"><span class="tag">${safe(r[2])}</span><h3>${safe(r[1])}</h3><p>${safe(r[3])}</p><a href="${r[4]}" target="_blank" rel="noopener">مشاهده منابع آموزشی ↗</a></article>`).join('');
}
function globalSearch(){
 const raw=$('#globalSearch').value.trim();if(!raw)return;
 const q=norm(raw);const exactBrand=brands.find(b=>[b.name_fa,b.name_en,b.id].some(x=>norm(x)===q));
 if(exactBrand){selectBrand(exactBrand);$('#vehicles').scrollIntoView({behavior:'smooth'});return;}
 let modelHit=null;
 for(const b of brands){const list=b.models||[];const m=list.find(x=>norm(x)===q)||list.find(x=>norm(x).startsWith(q))||list.find(x=>norm(x).includes(q));if(m){modelHit={b,m};break;}}
 if(modelHit){selectBrand(modelHit.b);selectModel(modelHit.m);$('#vehicles').scrollIntoView({behavior:'smooth'});return;}
 const aliasBrand=brands.find(b=>(b.search_aliases||[]).some(a=>norm(a)===q||norm(a).includes(q))||norm(b.name_fa+' '+b.name_en+' '+b.id).includes(q));
 if(aliasBrand){selectBrand(aliasBrand);$('#vehicles').scrollIntoView({behavior:'smooth'});return;}
 $('#partSearch').value=raw;$('#partCategory').value='همه';renderParts();$('#parts').scrollIntoView({behavior:'smooth'});
}
$('#modelSearch').addEventListener('input',e=>renderModels(e.target.value));
document.querySelectorAll('.model-tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.model-tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');activeTab=b.dataset.tab;renderTab()});
$('#partSearch').addEventListener('input',renderParts);$('#partCategory').addEventListener('change',renderParts);
document.querySelectorAll('#repairFilters button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#repairFilters button').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderRepairs(b.dataset.filter)});
$('#searchGo').onclick=globalSearch;$('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter')globalSearch()});
fetch('data/brands.json').then(r=>{if(!r.ok)throw Error('brands');return r.json()}).then(data=>{
 brands=data;renderBrands();
 const brandCount=$('#garageBrandCount'),modelCount=$('#garageModelCount');if(brandCount)brandCount.textContent=brands.length+'+';if(modelCount)modelCount.textContent=brands.reduce((n,b)=>n+(b.models||[]).length,0)+'+';
 const p=new URLSearchParams(location.search),wanted=p.get('brand');
 let chosen=brands.find(b=>b.id===wanted);
 const q=p.get('model')||p.get('q');
 if(!chosen&&q){const nq=norm(q);chosen=brands.find(b=>norm([b.name_fa,b.name_en,b.id,...(b.search_aliases||[])].join(' ')).includes(nq)||b.models?.some(m=>norm(m)===nq||norm(m).includes(nq)));}
 if(chosen){selectBrand(chosen);if(q){const nq=norm(q);const match=currentBrand.models.find(m=>norm(m)===nq)||currentBrand.models.find(m=>norm(m).includes(nq));if(match){$('#modelSearch').value='';selectModel(match);}}}else{currentBrand=null;currentModel='';renderBrands();$('#modelBrandTitle').textContent='یک برند را از فهرست انتخاب کن';$('#brandLogoLarge').src='images/cars-placeholder.svg';$('#brandLogoLarge').alt='هنوز برندی انتخاب نشده';$('#selectedModel h3').textContent='هنوز برندی انتخاب نشده';$('#selectedModel p').textContent='از فهرست کنار صفحه یکی از برندها را انتخاب کن تا مدل‌های همان سازنده نمایش داده شود.';renderModels();renderSystems();if(q){$('#partSearch').value=q;renderParts();$('#parts').scrollIntoView({behavior:'smooth'});}}

}).catch(()=>{$('#brandRail').innerHTML='<p class="empty">بارگذاری فهرست برندها ناموفق بود. سایت را با وب‌سرور محلی اجرا کن.</p>'});
renderSystems();renderParts();renderRepairs();
})();
