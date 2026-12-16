const glow=document.querySelector(".cursor-glow");
const finePointer=window.matchMedia("(pointer:fine)").matches;
if(glow&&finePointer){window.addEventListener("pointermove",e=>{glow.style.left=e.clientX+"px";glow.style.top=e.clientY+"px"},{passive:true});}
const revealItems=document.querySelectorAll(".reveal");
if("IntersectionObserver"in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target)}}),{threshold:.1});revealItems.forEach(item=>observer.observe(item));}else{revealItems.forEach(item=>item.classList.add("visible"));}
const menuButton=document.querySelector(".menu-toggle"),navigation=document.querySelector(".topbar nav");
if(menuButton&&navigation){menuButton.addEventListener("click",()=>{const open=navigation.classList.toggle("open");menuButton.setAttribute("aria-expanded",String(open));menuButton.setAttribute("aria-label",open?"Close menu":"Open menu")});navigation.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{navigation.classList.remove("open");menuButton.setAttribute("aria-expanded","false")}));}
const filterButtons=document.querySelectorAll("[data-filter]");
const projectCards=document.querySelectorAll(".project-grid [data-category],.extra-project-grid [data-category]");
filterButtons.forEach(button=>button.addEventListener("click",()=>{const filter=button.dataset.filter;filterButtons.forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active))});projectCards.forEach(card=>{const show=filter==="all"||card.dataset.category===filter;card.hidden=!show})}));
const heroArt=document.querySelector(".hero-art");
if(heroArt&&finePointer&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){window.addEventListener("pointermove",e=>{const x=(e.clientX/window.innerWidth-.5)*8,y=(e.clientY/window.innerHeight-.5)*8;heroArt.style.transform="translate3d("+x+"px,"+y+"px,0)"},{passive:true});}

const currentPage=(location.pathname.split("/").pop()||"index.html");
document.querySelectorAll(".topbar nav a").forEach(link=>{if(link.getAttribute("href")===currentPage)link.setAttribute("aria-current","page");});
