const search = document.querySelector('#archive-search');
const filter = document.querySelector('#archive-filter');
const cards = [...document.querySelectorAll('.archive-card')];
function update(){const q=search.value.normalize('NFC').toLowerCase().replace(/\s+/g,'');let n=0;for(const card of cards){const match=(!filter.value||card.dataset.category===filter.value)&&card.textContent.normalize('NFC').toLowerCase().replace(/\s+/g,'').includes(q);card.hidden=!match;if(match)n++;}document.querySelector('#archive-count').textContent=`${n}개 표현`;document.querySelector('#archive-empty').hidden=n!==0;}
search.addEventListener('input',update);filter.addEventListener('change',update);update();
