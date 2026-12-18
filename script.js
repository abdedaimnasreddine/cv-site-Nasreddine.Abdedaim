const nav = document.querySelector('nav');
const toggle = document.querySelector('.toggle');
function menu(open) {
  nav.classList.toggle('visible', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
}
toggle.addEventListener('click', () => menu(!nav.classList.contains('visible')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('visible')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) menu(false);
});
const links = [...nav.querySelectorAll('a'), document.querySelector('.contact')];
const sections = links.map(link => document.querySelector(link.hash));
let last;
function highlight() {
  let index = sections.findLastIndex(el => el.getBoundingClientRect().top <= innerHeight * .31);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = links.length - 1;
  if (index === last) return;
  links.forEach((link,i) => i === index ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
  last = index;
}
window.addEventListener('scroll', highlight, {passive:true});
window.addEventListener('resize', highlight);
highlight();

function select(button) {
  button.parentElement.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', el === button));
}
document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    select(button);
    const key = button.dataset.filter;
    document.querySelectorAll('.project').forEach(card => {
      card.hidden = key !== 'all' && !card.dataset.types.split(' ').includes(key);
    });
    highlight();
  });
});
document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.dataset.open);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
document.querySelectorAll('dialog:not(#privacy)').forEach(dialog => {
  dialog.querySelector('.close').onclick = dialog.querySelector('a').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
});
// Test AI4I 2020, 68 pannes. Seuils observés dans le notebook, sans interpolation.
const scores = [
  ['56/68','4','93,3 %'], ['58/68','7','89,2 %'],
  ['58/68','10','85,3 %'], ['64/68','135','32,2 %']
];
document.querySelectorAll('[data-level]').forEach(button => {
  button.onclick = () => {
    select(button);
    document.querySelectorAll('.stats b').forEach((b,i) => b.textContent = scores[button.dataset.level][i]);
  };
});
document.querySelectorAll('[data-metric]').forEach(button => {
  button.onclick = () => {
    select(button);
    const margin = button.dataset.metric === 'marge';
    const values = margin ? [6.9,21.6,0] : [18.4,16.6,12.1];
    document.querySelectorAll('.chart div').forEach((row,i) => {
      row.querySelector('i').style.width = values[i] / (margin ? 24 : 20) * 100 + '%';
      row.querySelector('b').textContent = values[i].toLocaleString('fr-FR') + (margin ? ' MAD' : ' %');
    });
    document.getElementById('metricInfo').textContent = margin
      ? 'Marge supplémentaire par client par rapport au groupe témoin. Le gain de l’offre A n’est pas statistiquement significatif.'
      : 'Part des clients ayant passé au moins une commande.';
  };
});
const copy = document.getElementById('copy');
let timer;
copy.onclick = async () => {
  const address = copy.previousElementSibling;
  const note = document.getElementById('note');
  try {
    await navigator.clipboard.writeText(address.textContent);
    note.textContent = 'Adresse e-mail copiée.';
  } catch {
    window.getSelection().selectAllChildren(address);
    note.textContent = 'Adresse sélectionnée. Utilisez la commande Copier.';
  }
  clearTimeout(timer);
  timer = setTimeout(() => note.textContent = '', 4000);
};

const themeButton = document.querySelector('.theme');
function setTheme(light) {
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  themeButton.setAttribute('aria-label', light ? 'Activer le thème sombre' : 'Activer le thème clair');
  themeButton.querySelector('use').setAttribute('href', light ? '#moon' : '#sun');
  document.querySelector('[name="theme-color"]').content = light ? '#f6f9ff' : '#080e19';
}
try { setTheme(localStorage.getItem('theme') === 'light'); } catch { setTheme(false); }
themeButton.onclick = () => {
  setTheme(document.documentElement.dataset.theme !== 'light');
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {}
};
// Conserver les principaux liens de la précédente version.
const anchors = { '#profil':'#accueil', '#top':'#accueil', '#parcours':'#experiences' };
function migrateAnchor() {
  if (anchors[location.hash]) location.replace(anchors[location.hash]);
}
window.addEventListener('hashchange', migrateAnchor);
migrateAnchor();

// Ouvrir la compétence liée avant que le navigateur fasse défiler la page.
function openSkill(hash) {
  const panel = document.getElementById(hash.slice(1));
  if (panel && panel.matches('.skills details')) panel.open = true;
}
document.querySelectorAll('.tool').forEach(link => {
  link.addEventListener('click', () => openSkill(link.hash));
});
window.addEventListener('hashchange', () => openSkill(location.hash));
openSkill(location.hash);
document.querySelector('#privacy .close').onclick = () => document.querySelector('#privacy').close();
