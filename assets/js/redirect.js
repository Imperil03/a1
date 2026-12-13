// Старые закладки ведут к тому же разделу новой страницы.
(() => {
  const destination = new URL(document.querySelector('link[rel="canonical"]').href);
  destination.search = location.search;
  if (!destination.hash) destination.hash = location.hash;
  location.replace(destination.href);
})();
