document.addEventListener("DOMContentLoaded",function(){
const year=document.querySelector("[data-year]");if(year)year.textContent=new Date().getFullYear();
const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".main-nav");
if(menu&&nav){menu.addEventListener("click",function(){const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Закрыть меню":"Открыть меню")});nav.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false")})})}
const reveals=document.querySelectorAll(".reveal");
if("IntersectionObserver"in window){const obs=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add("visible");obs.unobserve(e.target)}})},{threshold:.12});reveals.forEach(function(el){obs.observe(el)})}else{reveals.forEach(function(el){el.classList.add("visible")})}
const motionEls=document.querySelectorAll(".principles article,.program-card,.detail-card,.faq-list details,.plans article,.about-photo,.quiz-panel");
motionEls.forEach(function(el){el.classList.add("scroll-in")});
const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if(reduceMotion||!("IntersectionObserver"in window)){motionEls.forEach(function(el){el.classList.add("in-view")})}
else{const motionObserver=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add("in-view");motionObserver.unobserve(entry.target)}})},{threshold:.12});motionEls.forEach(function(el){motionObserver.observe(el)})}
const metaphorButtons=document.querySelectorAll("[data-metaphor]");
const metaphorResult=document.querySelector("[data-metaphor-result]");
if(metaphorButtons.length&&metaphorResult){
 const cardContent={
  threshold:{title:"Порог",prompt:"Что вы давно хотите начать, но всё ещё ждёте подходящего момента?",note:"Иногда первый шаг — не большая перемена, а честно назвать то, что хочется попробовать. Курс «5 ключей» помогает замечать повторяющиеся внутренние реакции и постепенно возвращать себе выбор.",course:"courses.html#resource",start:"site_card_threshold"},
  reflection:{title:"Отражение",prompt:"Какую привычную мысль или реакцию вы хотели бы рассмотреть под другим углом?",note:"Если вам интересна тема усвоенных установок и повторяющихся сценариев, посмотрите программу практикума «Привычный сценарий — новый выбор» и уточните, подходит ли вам этот формат.",course:"courses.html#intensive",start:"site_card_reflection"},
  seed:{title:"Росток",prompt:"Какую небольшую привычку или действие вы готовы бережно взрастить в ближайшие дни?",note:"Начать можно с небольших упражнений и наблюдения за своим ресурсом. Посмотрите, как устроен готовый курс «5 ключей»: пять тем, пять недель и последовательная практика.",course:"courses.html#resource",start:"site_card_seed"},
  path:{title:"Путь",prompt:"Какой следующий шаг будет для вас достаточно маленьким, но реальным?",note:"Если вам важна регулярность и поддерживающее окружение, познакомьтесь с форматами закрытого клуба и сравните условия участия.",course:"club.html#plans",start:"site_card_path"}
 };
 const title=metaphorResult.querySelector("[data-metaphor-title]");
 const prompt=metaphorResult.querySelector("[data-metaphor-prompt]");
 const note=metaphorResult.querySelector("[data-metaphor-note]");
 const bot=metaphorResult.querySelector("[data-metaphor-bot]");
 const course=metaphorResult.querySelector("[data-metaphor-course]");
 metaphorButtons.forEach(function(button){
  button.addEventListener("click",function(){
   const key=button.getAttribute("data-metaphor"),item=cardContent[key];
   if(!item)return;
   metaphorButtons.forEach(function(other){const selected=other===button;other.setAttribute("aria-pressed",String(selected));other.classList.toggle("selected",selected)});
   title.textContent=item.title;prompt.textContent=item.prompt;note.textContent=item.note;
   bot.href="https://t.me/SvetlanaGrebenyuk_Bot?start="+item.start;
   course.href=item.course;
   metaphorResult.hidden=false;
   metaphorResult.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"nearest"});
  });
 });
}
const quiz=document.querySelector("[data-quiz]");if(!quiz)return;
const questions=[
{label:"ВОПРОС 1 ИЗ 3",text:"Что сейчас чаще всего занимает ваши мысли?",options:[["overload","Слишком много дел и мало пауз"],["clarity","Не понимаю, чего хочу именно я"],["boundaries","Сложно говорить «нет» и выбирать себя"]]},
{label:"ВОПРОС 2 ИЗ 3",text:"Что хотелось бы изменить в первую очередь?",options:[["overload","Замечать усталость и вовремя останавливаться"],["clarity","Лучше понимать свои желания и ориентиры"],["boundaries","Спокойнее обозначать личные границы"]]},
{label:"ВОПРОС 3 ИЗ 3",text:"Какой формат сейчас кажется наиболее комфортным?",options:[["overload","Небольшие уроки и практики самостоятельно"],["clarity","Структурированная программа с последовательными шагами"],["boundaries","Регулярное пространство и поддержка сообщества"]]}];
const results={
overload:["Начните с внимания к своему ресурсу","Возможно, полезно начать с наблюдения за повторяющимися реакциями. Курс «5 ключей» выстроен как пять недель практики, чтобы замечать сценарий и возвращать себе выбор.","courses.html"],
clarity:["Начните с ясности и наблюдения","Курс «5 ключей» помогает увидеть автоматические реакции и постепенно выбирать другой способ действия. Посмотрите пять тем курса и решите, откликается ли вам такой формат.","courses.html"],
boundaries:["Начните с личных границ","Вам может быть близка тема личных границ. Посмотрите предложенную структуру практикума и уточните у Светланы, готов ли он к покупке.","courses.html#intensive"]};
let step=0;const answers=[];
const question=quiz.querySelector("[data-question]"),opts=quiz.querySelector("[data-options]"),result=quiz.querySelector("[data-result]");
const label=quiz.querySelector("[data-step-label]"),count=quiz.querySelector("[data-progress-count]"),bar=quiz.querySelector("[data-progress-bar]"),back=quiz.querySelector("[data-back]"),next=quiz.querySelector("[data-next]");
function render(){const q=questions[step];label.textContent=q.label;count.textContent="0"+(step+1)+" / 03";bar.style.width=((step+1)/3*100)+"%";question.textContent=q.text;opts.innerHTML="";
q.options.forEach(function(item){const b=document.createElement("button");b.type="button";b.textContent=item[1];b.className=answers[step]===item[0]?"selected":"";b.addEventListener("click",function(){answers[step]=item[0];opts.querySelectorAll("button").forEach(function(x){x.classList.toggle("selected",x===b)});next.disabled=false});opts.appendChild(b)});
back.disabled=step===0;next.disabled=!answers[step];next.textContent=step===2?"Получить результат →":"Далее →";result.hidden=true;opts.hidden=false;question.hidden=false;quiz.querySelector(".quiz-meta").hidden=false;quiz.querySelector(".quiz-controls").hidden=false;back.hidden=false;next.hidden=false}
function showResult(){const tally={overload:0,clarity:0,boundaries:0};answers.forEach(function(a){tally[a]++});const winner=Object.keys(tally).sort(function(a,b){return tally[b]-tally[a]})[0];const r=results[winner];question.hidden=true;opts.hidden=true;quiz.querySelector(".quiz-meta").hidden=true;back.hidden=true;next.hidden=true;result.innerHTML="<small>ВАШ РЕЗУЛЬТАТ</small><h3>"+r[0]+"</h3><p>"+r[1]+"</p><a href='"+r[2]+"'>Посмотреть подходящий формат →</a> &nbsp; <a href='https://t.me/svetlana_grebenyuk' target='_blank' rel='noopener'>Спросить в Telegram ↗</a>";result.hidden=false;bar.style.width="100%"}
back.addEventListener("click",function(){if(step>0){step--;render()}});
next.addEventListener("click",function(){if(!answers[step])return;if(step<2){step++;render()}else showResult()});render();
});