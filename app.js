let current = 0;
const useCanvasApi = location.protocol === 'http:' && location.hostname === '127.0.0.1';
const slides = [...document.querySelectorAll('.slide')];
const counter = document.querySelector('#counter');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');

async function show(slide) {
  if (useCanvasApi) {
    try {
      const response = await fetch('/slide', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ slide })
      });
      if (response.ok) {
        const state = await response.json();
        render(state.currentSlide);
        return;
      }
    } catch {
      render(slide);
      return;
    }
  } else {
    try {
      localStorage.setItem('fireproof-paper-slide', String(slide));
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
  }
  render(slide);
}

function render(slide) {
  current = slide;
  slides.forEach((item, index) => item.classList.toggle('active', index === slide));
  counter.textContent = `${String(slide + 1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;
  prev.disabled = slide === 0;
  next.disabled = slide === slides.length - 1;
}

prev.addEventListener('click', () => show(Math.max(0, current - 1)));
next.addEventListener('click', () => show(Math.min(slides.length - 1, current + 1)));
document.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'PageDown') show(Math.min(slides.length - 1, current + 1));
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') show(Math.max(0, current - 1));
  if (event.key === 'Home') show(0);
  if (event.key === 'End') show(slides.length - 1);
});

if (useCanvasApi) {
  fetch('/state').then(r => r.json()).then(state => render(state.currentSlide)).catch(() => render(0));
} else {
  let savedSlide = 0;
  try {
    const storedSlide = Number(localStorage.getItem('fireproof-paper-slide'));
    if (Number.isInteger(storedSlide) && storedSlide >= 0 && storedSlide < slides.length) savedSlide = storedSlide;
  } catch {
    // Start from the cover when browser storage is unavailable.
  }
  render(savedSlide);
}
