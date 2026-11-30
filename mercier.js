'use strict';
/* Interactions communes : navigation, formulaires, aperçus et comparateur. */
const REQUIRED = ['nom', 'telephone', 'commune', 'description'];
function checkQuote(values) {
 const errors = {};
 REQUIRED.forEach(key => { if (!String(values[key] || '').trim()) errors[key] = 'Veuillez renseigner ce champ.'; });
 if (values.telephone && !/^(?:\+|00)?[\d\s().-]{8,22}$/.test(values.telephone.trim())) errors.telephone = 'Indiquez un numéro de téléphone valide.';
 if (values.telephone && (values.telephone.replace(/\D/g, '').length < 9 || values.telephone.replace(/\D/g, '').length > 15)) errors.telephone = 'Indiquez un numéro de téléphone valide.';
 if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Vérifiez le format de votre adresse e-mail.';
 if (!values.prestations || !values.prestations.length) errors.prestations = 'Choisissez au moins une prestation.';
 if (values.surface && (!Number.isFinite(Number(values.surface)) || Number(values.surface) <= 0 || Number(values.surface) > 100000)) errors.surface = 'Indiquez une surface supérieure à 0 et inférieure à 100 000 m².';
 const photos = Array.from(values.photos || []);
 if (photos.length > 5) errors.photos = 'Sélectionnez 5 photos au maximum.';
 else if (photos.some(f => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) errors.photos = 'Utilisez uniquement des images JPG, PNG ou WebP.';
 else if (photos.some(f => f.size > 10 * 1024 * 1024)) errors.photos = 'Chaque photo doit peser 10 Mo au maximum.';
 return errors;
}
if (typeof module !== 'undefined') module.exports = { checkQuote };
if (typeof document !== 'undefined') {
 const toggle = document.querySelector('.menu-toggle');
 const nav = document.querySelector('.site-nav');
 if (toggle && nav) {
  const close = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); };
  toggle.addEventListener('click', () => { const expanded = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded',String(expanded)); nav.classList.toggle('open',expanded); });
  nav.addEventListener('click',e => { if(e.target.closest('a')) close(); });
  document.addEventListener('keydown',e => { if(e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
  window.matchMedia('(min-width:761px)').addEventListener('change',close);
 }
 const sticky = document.querySelector('.mobile-actions');
 const primaryActions = document.querySelector('.hero .actions, .quote-aside, .paint-hero .actions');
 if(sticky && primaryActions && typeof IntersectionObserver !== 'undefined') {
  new IntersectionObserver(entries => sticky.classList.toggle('is-hidden',entries[0].isIntersecting || entries[0].boundingClientRect.top > 0),{threshold:0}).observe(primaryActions);
 }
 function sizePreview(el) { const width=Number(el.dataset.width),height=Number(el.dataset.height);const scale=el.clientWidth/width;el.style.height=height*scale+'px';el.querySelector('iframe').style.transform=`scale(${scale})`; }
 document.querySelectorAll('.preview-scale').forEach(el => { sizePreview(el); if(typeof ResizeObserver !== 'undefined') new ResizeObserver(() => sizePreview(el)).observe(el); });
 document.querySelectorAll('[data-dialog]').forEach(btn => btn.addEventListener('click',()=>document.getElementById(btn.dataset.dialog).showModal()));
 document.querySelectorAll('.close-dialog').forEach(btn => btn.addEventListener('click',()=>btn.closest('dialog').close()));
 document.querySelectorAll('.gallery-open').forEach(btn => btn.addEventListener('click',()=>{const dialog=document.getElementById('galerie-dialog');const img=dialog.querySelector('img');img.src=btn.querySelector('img').src;img.alt=btn.querySelector('img').alt;dialog.showModal();}));
 document.querySelectorAll('.compare').forEach(box=>{const range=box.querySelector('input[type=range]'),output=box.querySelector('output');const update=()=>{box.querySelector('.compare-stage').style.setProperty('--position',range.value+'%');output.value=`Partie avant : ${range.value} %. Photos réelles à intégrer.`;};range.addEventListener('input',update);update();});
 const form=document.querySelector('.quote-form');
 if(form) {
  const card=form.closest('.form-card'),success=card.querySelector('.confirmation'),summary=form.querySelector('.error-summary');
  function values(){const data=Object.fromEntries(new FormData(form));data.prestations=Array.from(form.querySelectorAll('[name=prestations]:checked')).map(x=>x.value);data.photos=form.querySelector('[name=photos]').files;return data;}
  function clearErrors(){form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));form.querySelectorAll('.error-text').forEach(x=>x.textContent='');summary.hidden=true;summary.textContent='';}
  function showErrors(errors){clearErrors();Object.entries(errors).forEach(([name,message])=>{const error=form.querySelector('#'+name+'-error');if(error) error.textContent=message;const controls=form.querySelectorAll('[name="'+name+'"]');controls.forEach(x=>x.setAttribute('aria-invalid','true'));});if(Object.keys(errors).length){summary.textContent=`La demande n’est pas prête. Corrigez ${Object.keys(errors).length} champ(s) indiqué(s) ci-dessous.`;summary.hidden=false;}}
  function confirm(data,focus=true){form.classList.add('is-sent');success.hidden=false;const list=success.querySelector('dl');list.replaceChildren();[['Nom',data.nom],['Commune',data.commune],['Prestations',data.prestations.join(', ')]].forEach(([a,b])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;list.append(dt,dd);});if(focus)success.focus();}
  function resetView(){success.hidden=true;form.classList.remove('is-sent');clearErrors();}
  form.addEventListener('submit',e=>{e.preventDefault();const data=values(),errors=checkQuote(data);showErrors(errors);if(Object.keys(errors).length)summary.focus();else confirm(data);});
  card.querySelector('.reset-form').addEventListener('click',()=>{resetView();form.querySelector('input').focus();});
  form.querySelector('[name=photos]').addEventListener('change',e=>{const n=e.target.files.length;document.getElementById('photos-selected').textContent=n?`${n} photo(s) sélectionnée(s), sans envoi.`:'';});
  const selection=new URLSearchParams(location.search).get('prestation');
  form.querySelectorAll('[name=prestations]').forEach(x=>{if(x.value===selection)x.checked=true;});
  const demo={nom:'Exemple de saisie',telephone:'06 00 00 00 00',email:'exemple@example.com',commune:'Viry',surface:'35',periode:'À définir',description:'Nous souhaitons préparer et peindre les murs et le plafond du salon avant notre emménagement.'};
  document.querySelectorAll('[data-form-state]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-form-state]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));resetView();form.reset();document.getElementById('photos-selected').textContent='';const state=btn.dataset.formState;if(state==='empty')return;Object.entries(demo).forEach(([key,v])=>form.elements.namedItem(key).value=v);form.querySelector('[name=prestations]').checked=true;if(state==='error'){form.elements.namedItem('telephone').value='12';form.elements.namedItem('email').value='adresse-incomplete';showErrors(checkQuote(values()));}if(state==='success')confirm(values(),false);}));
 }
}
