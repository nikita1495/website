document.addEventListener("DOMContentLoaded",function(){
  const year=document.querySelector("[data-year]");
  if(year) year.textContent=new Date().getFullYear();

  const menu=document.querySelector(".menu-toggle");
  const nav=document.querySelector(".main-nav");
  if(menu&&nav){
    menu.addEventListener("click",function(){
      const open=nav.classList.toggle("open");
      menu.setAttribute("aria-expanded",String(open));
      menu.setAttribute("aria-label",open?"Закрыть меню":"Открыть меню");
    });
    nav.querySelectorAll("a").forEach(function(link){
      link.addEventListener("click",function(){
        nav.classList.remove("open");
        menu.setAttribute("aria-expanded","false");
      });
    });
  }

  const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls=document.querySelectorAll(".reveal");
  const motionEls=document.querySelectorAll(".principles article,.premium-product,.detail-card,.faq-list details,.plans article,.about-photo,.quiz-panel");
  motionEls.forEach(function(el){el.classList.add("scroll-in")});
  if(reduceMotion||!("IntersectionObserver" in window)){
    revealEls.forEach(function(el){el.classList.add("visible")});
    motionEls.forEach(function(el){el.classList.add("in-view")});
    return;
  }
  const revealObserver=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){entry.target.classList.add("visible");revealObserver.unobserve(entry.target)}
    });
  },{threshold:.12});
  revealEls.forEach(function(el){revealObserver.observe(el)});
  const motionObserver=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){entry.target.classList.add("in-view");motionObserver.unobserve(entry.target)}
    });
  },{threshold:.12});
  motionEls.forEach(function(el){motionObserver.observe(el)});
});
