// Dashes run along many lines of this page. Where nobody looks, they rest.

const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) target.toggleAttribute('data-away', !isIntersecting);
});
for (const section of document.querySelectorAll('main > section')) observer.observe(section);
