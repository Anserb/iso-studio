const kernels = {
  'debian-13': [['standard', 'Standard'], ['real-time', 'Real-time']],
  'ubuntu-24.04': [['generic', 'Generic'], ['hwe', 'HWE'], ['low-latency', 'Low-latency']],
  arch: [['standard', 'Standard'], ['lts', 'LTS'], ['zen', 'Zen'], ['hardened', 'Hardened']],
  'fedora-44': [['standard', 'Standard'], ['debug', 'Debug']],
};
const desktops = [['xfce', 'Xfce'], ['gnome', 'GNOME'], ['plasma', 'KDE Plasma'], ['terminal', 'Τερματικό']];
const distro = document.querySelector('#distro');
const kernel = document.querySelector('#kernel');
const desktop = document.querySelector('#desktop');
const recipe = document.querySelector('#recipe');
const status = document.querySelector('#copy-status');

function setOptions(select, options) {
  const selected = select.value;
  select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
  if (options.some(([value]) => value === selected)) select.value = selected;
}

function updateRecipe() {
  recipe.textContent = [
    `distro: ${distro.value}`,
    `kernel: ${kernel.value}`,
    `desktop: ${desktop.value}`,
    'architecture: x86_64',
    'output: live.iso',
  ].join('\n');
  recipe.classList.remove('changed');
  requestAnimationFrame(() => recipe.classList.add('changed'));
  status.textContent = '';
}

function updateDistro() {
  setOptions(kernel, kernels[distro.value]);
  setOptions(desktop, distro.value === 'arch' ? [desktops[0], desktops[3]] : desktops);
  updateRecipe();
}

distro.addEventListener('change', updateDistro);
kernel.addEventListener('change', updateRecipe);
desktop.addEventListener('change', updateRecipe);
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(recipe.textContent);
    status.textContent = 'Η σύνοψη αντιγράφηκε.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(recipe);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Η σύνοψη επιλέχθηκε. Πάτησε Ctrl+C ή ⌘C.';
  }
});

const requested = new URLSearchParams(location.search).get('distro');
if (Object.hasOwn(kernels, requested)) {
  distro.value = requested;
  updateDistro();
}
