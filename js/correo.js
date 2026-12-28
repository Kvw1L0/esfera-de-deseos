const $=id=>document.getElementById(id), models=[
 ['Rodolfo',262,122,785,1112,90,325,366,85,8,'#d62852'],
 ['Santa',385,130,1229,1740,220,827,790,57.5,11,'#163461'],
 ['Galletitas',253,115,768,1088,130,346,510,67,6,'#00755f'],
 ['Duende',469,117,1194,1686,197,518,796,118,6,'#c37813'],
 ['Nieve',338,182,1194,1686,191,400,816,118,7,'#178c86'],
 ['Jengibre',339,183,1194,1686,191,400,816,118,7,'#ad3329']
],images=models.map((m,i)=>{
 const img=new Image();img.src='/assets/papel'+i+'.webp';
 const l=document.createElement('label');l.innerHTML='<input type="radio" name="style" value="'+i+'" '+(i===0?'checked':'')+'><canvas width="400" height="566"></canvas><span>'+m[0]+'</span>';$('papers').append(l);return img
});
let selected,author,message,timer,writing,sending=false,requestId=null;
const clean=s=>s.trim().replace(/\s+/g,' ');
function paper(canvas,i,body='',signature=''){
 const [,sx,sy,w,h,x,y,width,gap,n]=models[i],ctx=canvas.getContext('2d');
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);if(i>=3){
 ctx.save();ctx.rotate(i===3?-.0805:.065);ctx.drawImage(images[i],-sx-3,-sy-3);ctx.restore();
 ctx.fillStyle='#f5e6cf';ctx.fillRect(455,188,586,162);ctx.fillRect(165,1190,398,66);
 ctx.textAlign='center';ctx.fillStyle='#004950';ctx.font='700 92px Caveat,cursive';ctx.fillText('Querido Santa,',746,298,555);
 }else{
 ctx.drawImage(images[i],sx,sy,w,h,0,0,w,h);
 const [a,b,c,d,size]=[[113,210,315,72,50],[432,697,373,98,70],[236,224,306,75,48]][i];
 ctx.fillStyle=['#fff7ee','#fff','#fbfaf8'][i];ctx.fillRect(a,b,c,d);
 ctx.textAlign='center';ctx.fillStyle='#bd2340';ctx.font='700 '+size+'px Caveat, cursive';ctx.fillText('Querido Santa,',a+c/2,b+d*.77,c-6);
 }if(!body)return;
 ctx.textAlign='left';ctx.fillStyle='#193560';
 const split=t=>Array.from(t).reduce((lines,ch)=>{
 let k=lines.length-1,v=lines[k]+ch;
 if(ctx.measureText(v).width>width){
 let j=v.lastIndexOf(' ');if(j<1)j=v.length-1;
 lines[k]=v.slice(0,j);lines.push(v.slice(j).trimStart())
 }else lines[k]=v;
 return lines},['']).filter(Boolean);
 let lines;
 for(let fs=[45,51,45,59,59,59][i];fs>=10;fs--){ctx.font='600 '+fs+'px Caveat, "Segoe Print", cursive';lines=split(body);if(lines.length<n)break}
 const ink=[...lines,'Con cariño, '+signature];let delay=0;
 const base=document.createElement('canvas');base.width=canvas.width;base.height=canvas.height;base.getContext('2d').drawImage(canvas,0,0);
 function paint(t){
 ctx.drawImage(base,0,0,w,h);let left=t;
 ink.forEach((line,k)=>{
 const chars=Array.from(line),sign=k===ink.length-1;
 ctx.fillStyle=sign?'#a22239':'#193560';ctx.save();ctx.beginPath();const lineY=sign&&i>=3?1319:y+k*gap;ctx.rect(x,lineY-gap,width*Math.min(1,Math.max(0,left/chars.length)),gap*1.4);ctx.clip();
 ctx.fillText(line,x,lineY-5,sign&&i>=3?510:width);ctx.restore();left-=chars.length
 });
 $('bottom').getContext('2d').drawImage(canvas,0,566,800,566,0,0,800,566)
 }
 const total=Array.from(ink.join('')).length,begin=performance.now();
 function frame(now){const t=(now-begin)/17;paint(t);if(t<total)writing=requestAnimationFrame(frame);else $('send').disabled=false}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(total);$('send').disabled=false}else writing=requestAnimationFrame(frame)
}
$('start').onsubmit=e=>{e.preventDefault();selected=Number(new FormData(e.target).get('style'));author=clean($('name').value);$('editor').showModal();$('wish').focus()};
$('back').onclick=()=>$('editor').close();
$('wish').oninput=()=>{$('wish').setCustomValidity('');$('count').textContent=$('wish').value.length+' / 140'};
$('compose').onsubmit=e=>{
 e.preventDefault();message=clean($('wish').value);requestId=null;
 if(!message){$('wish').setCustomValidity('Escribe tu deseo');$('wish').reportValidity();return}
 $('editor').close();$('home').hidden=true;$('review').hidden=false;$('send').disabled=true;$('notice').textContent='';
 $('scene').style.setProperty('--liner',models[selected][10]);paper($('letter'),selected,message,author);window.scrollTo(0,0)
};
$('edit').onclick=()=>{cancelAnimationFrame(writing);$('review').hidden=true;$('home').hidden=false;$('editor').showModal();$('wish').focus()};
$('send').onclick=async()=>{
 if(sending)return;
 if(window.containsBlockedWords?.(author)||window.containsBlockedWords?.(message)){$('notice').textContent='Revisa las palabras de tu carta y tu nombre.';return}
 sending=true;$('send').disabled=$('edit').disabled=true;$('notice').textContent='Entregando tu carta…';
 try{
 if(!window.EsferaDB||window.EsferaDB.isDemoMode)throw Error();
 requestId ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,"0")).join("");
 const result=await window.EsferaDB.submitWish({author,message,paper:selected,requestId});
 if(result.status==='rejected')throw Error('blocked');
 }catch(e){$('notice').textContent=e.message==='blocked'?'Revisa las palabras de tu carta.':'No pudimos confirmar el envío. Revisa tu conexión.';sending=false;$('send').disabled=$('edit').disabled=false;return}
 $('notice').textContent='';$('review').classList.add('sending');
 setTimeout(()=>{
 $('review').hidden=true;$('done').hidden=false;$('download').href=$('letter').toDataURL();
 let seconds=30;const tick=()=>$('timer').textContent='La pantalla se limpiará en '+seconds+' s';tick();
 timer=setInterval(()=>{if(--seconds===0)reset();else tick()},1000)
 },matchMedia('(prefers-reduced-motion: reduce)').matches?100:4100)
};
function reset(){
 clearInterval(timer);$('download').removeAttribute('href');$('start').reset();$('compose').reset();$('wish').oninput();$('name').value=$('wish').value=author=message='';requestId=null;$('review').classList.remove('sending');
 for(const id of ['letter','bottom'])$(id).width=$(id).width;
 $('done').hidden=true;$('home').hidden=false;sending=false;$('edit').disabled=false;window.scrollTo(0,0)
}
$('again').onclick=reset;
const startBtn=$('start').querySelector('button');startBtn.disabled=true;
Promise.all([...images.map(im=>im.decode()),document.fonts.load('600 40px Caveat').catch(()=>{}),document.fonts.load('700 40px Caveat').catch(()=>{})]).then(()=>{
 document.querySelectorAll('#papers canvas').forEach((c,i)=>paper(c,i));startBtn.disabled=false
}).catch(()=>{startBtn.disabled=false;startBtn.textContent='Volver a cargar papeles';startBtn.onclick=e=>{e.preventDefault();location.reload()}});
