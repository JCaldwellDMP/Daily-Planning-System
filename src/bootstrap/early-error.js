
window.addEventListener('error', (event) => {
  const root = document.getElementById('root');
  if (!root || root.childElementCount) return;
  const message = document.createElement('pre');
  message.textContent = 'DPS could not start.\n' + (event.message || 'Reload the application and try again.');
  root.append(message);
});
