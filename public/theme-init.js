// Set light/dark before the first paint (its own file so the page can ban inline scripts).
try {
  var t = localStorage.getItem('inkleaf-theme');
  if (t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark');
} catch (e) {}
