export const photoWallpapers = [{"id":"gaming-city","name":"Neon City","category":"Gaming","url":"/assets/wallpapers/gaming-city.png","animated":false},{"id":"office-architecture","name":"Quiet Architecture","category":"Office","url":"/assets/wallpapers/office-architecture.png","animated":false},{"id":"nature-alpine","name":"Alpine Dawn","category":"Nature","url":"/assets/wallpapers/nature-alpine.png","animated":false},{"id":"space-orbit","name":"Orbital Blue","category":"Space","url":"/assets/wallpapers/space-orbit.png","animated":false}];
const groups = {
  Gaming: ['#080b20', '#a855f7', '#22d3ee'], Office: ['#e4eaf2', '#334155', '#94a3b8'],
  Nature: ['#082f24', '#34d399', '#a7f3d0'], Space: ['#070617', '#6366f1', '#f0abfc'],
  Abstract: ['#171128', '#fb7185', '#818cf8'], Ocean: ['#062535', '#06b6d4', '#bae6fd'],
};
export const wallpapers = Object.entries(groups).flatMap(([category, colors]) => Array.from({ length: 12 }, (_, i) => ({
  id: `${category.toLowerCase()}-${i + 1}`, name: `${category} ${String(i + 1).padStart(2, '0')}`, category,
  animated: i >= 8, colors, variant: i,
})));
export const findWallpaper = id => wallpapers.find(w => w.id === id);
export function wallpaperSvg(id, animate = true) {
  const w = findWallpaper(id); if (!w) throw Error('Άγνωστη ταπετσαρία.');
  const [bg, a, b] = w.colors; const n = w.variant;
  const shapes = w.category === 'Nature' || w.category === 'Ocean'
    ? `<circle cx="${950 + n * 24}" cy="280" r="130" fill="${b}"/><path d="M0 800L400 ${240 + n * 20} 900 780 1260 360 1920 820V1080H0Z" fill="${a}"/><path d="M0 950L620 620 1000 920 1600 ${500 + n * 22} 1920 900V1080H0Z" fill="${bg}" opacity=".65"/>`
    : w.category === 'Space'
      ? `<circle cx="${1100 + n * 20}" cy="470" r="${200 + n * 8}" fill="url(#g)"/>${Array.from({length:70},(_,i)=>`<circle cx="${(i*137+n*29)%1920}" cy="${(i*83+n*11)%1080}" r="${1+i%3}" fill="${b}" opacity=".7"/>`).join('')}`
      : w.category === 'Gaming'
        ? Array.from({length:11},(_,i)=>`<path d="M${i*220-300} 1080L${i*220+500+n*12} 0" stroke="${i%2?a:b}" stroke-width="${8+i%4*4}" opacity=".38"/>`).join('')
        : `<circle cx="${480 + n * 65}" cy="480" r="480" fill="url(#g)"/><circle cx="1400" cy="${300 + n * 30}" r="440" fill="${b}" opacity=".24"/><path d="M0 980Q900 ${n*35} 1920 740V1080H0Z" fill="${a}" opacity=".22"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><linearGradient id="g"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1920" height="1080" fill="${bg}"/><g>${shapes}${w.animated && animate ? '<animateTransform attributeName="transform" type="translate" values="0 0;36 -24;0 0" dur="18s" repeatCount="indefinite"/>' : ''}</g></svg>`;
}
export function wallpaperFiles(c, desktop) {
  if (!c.wallpaperPreset) return {};
  const w = findWallpaper(c.wallpaperPreset); if (!w) throw Error('Άγνωστη ταπετσαρία.');
  const image = '/usr/share/backgrounds/linux-studio-gallery.svg';
  const files = { [image]: wallpaperSvg(w.id, false) };
  if (!w.animated) return files;
  if (desktop !== 'kde') throw Error('Οι animated ταπετσαρίες της συλλογής χρειάζονται KDE Plasma 6.');
  const root = '/usr/share/plasma/wallpapers/org.linuxstudio.motion';
  files[root + '/metadata.json'] = JSON.stringify({ KPackageStructure:'Plasma/Wallpaper', KPlugin:{ Id:'org.linuxstudio.motion', Name:w.name, Description:'Linux Studio animated wallpaper', Version:'1.0', License:'MIT', Authors:[{Name:'Linux Studio'}] }, 'X-Plasma-API':'declarativeappletscript', 'X-Plasma-API-Minimum-Version':'6.0', 'X-Plasma-MainScript':'ui/main.qml' });
  const [bg,a,b]=w.colors;
  files[root + '/contents/ui/main.qml'] = `import QtQuick\nimport org.kde.plasma.plasmoid\nWallpaperItem {
  id: root
  Rectangle { anchors.fill: parent; color: '${bg}' }
  Repeater { model: ${w.category === 'Space' ? 42 : 12}
    Rectangle { id: orb; required property int index
      width: root.width * (0.06 + (index % 5) * 0.04); height: width
      radius: ${w.category === 'Gaming' ? 8 : 1000}; rotation: ${w.variant * 7}
      color: index % 2 ? '${a}' : '${b}'; opacity: 0.22
      x: (index * 0.173 % 1) * root.width; y: (index * 0.291 % 1) * root.height
      SequentialAnimation on y { loops: Animation.Infinite
        NumberAnimation { to: (orb.index * 0.291 % 1) * root.height + 120; duration: 9000 + orb.index * 700; easing.type: Easing.InOutSine }
        NumberAnimation { to: (orb.index * 0.291 % 1) * root.height; duration: 9000 + orb.index * 700; easing.type: Easing.InOutSine }
      }
    }
  }
}\n`;
  return files;
}
