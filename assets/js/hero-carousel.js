(() => {
  const carousel = document.querySelector('.hero-photo-carousel');
  if (!carousel) return;

  const slides = [...carousel.querySelectorAll('.hero-slide')];
  if (slides.length < 2) return;

  let current = slides.findIndex(slide => slide.classList.contains('is-active'));
  if (current < 0) current = 0;
  slides.forEach((slide, index) => slide.setAttribute('aria-hidden', index === current ? 'false' : 'true'));

  window.setInterval(() => {
    if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    slides[current].classList.remove('is-active');
    slides[current].setAttribute('aria-hidden', 'true');
    current = (current + 1) % slides.length;
    slides[current].classList.add('is-active');
    slides[current].setAttribute('aria-hidden', 'false');
  }, 6000);
})();
