import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);

export async function hostAppearance() {
  if (process.platform === 'win32') {
    let mode = 'Μη διαθέσιμο';
    try {
      const { stdout } = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$v=Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' -ErrorAction Stop; if($v.AppsUseLightTheme -eq 0){'dark'}else{'light'}"], { windowsHide: true, timeout: 8000 });
      mode = stdout.trim() === 'dark' ? 'Σκούρο' : 'Φωτεινό';
    } catch { }
    return { platform: 'Windows', desktop: 'Windows Desktop', mode, targets: ['theme','wallpaper','fonts','taskbar'], detail: 'Διαχείριση του πραγματικού θέματος από τις ρυθμίσεις Windows. Οι αλλαγές εδώ αφορούν τον υπολογιστή σου, όχι το ISO.' };
  }
  if (process.platform !== 'linux') return { platform: process.platform, desktop: 'Μη υποστηριζόμενο', targets: [], detail: 'Η διαχείριση θέματος υπολογιστή διατίθεται σε Windows και Linux.' };
  const session = `${process.env.XDG_CURRENT_DESKTOP || ''}:${process.env.DESKTOP_SESSION || ''}`.toLowerCase();
  const desktop = /kde|plasma/.test(session) ? 'KDE Plasma' : /xfce/.test(session) ? 'Xfce' : /gnome|ubuntu/.test(session) ? 'GNOME' : 'Άγνωστο desktop';
  let mode = 'Μη διαθέσιμο';
  try {
    if (desktop === 'GNOME') mode = (await run('gsettings', ['get','org.gnome.desktop.interface','color-scheme'], { timeout: 5000 })).stdout.trim();
    if (desktop === 'Xfce') mode = (await run('xfconf-query', ['-c','xsettings','-p','/Net/ThemeName'], { timeout: 5000 })).stdout.trim();
    if (desktop === 'KDE Plasma') mode = (await run('kreadconfig6', ['--file','kdeglobals','--group','General','--key','ColorScheme'], { timeout: 5000 })).stdout.trim();
  } catch { }
  return { platform:'Linux', desktop, mode, targets: desktop === 'Άγνωστο desktop' ? [] : desktop === 'GNOME' ? ['theme','wallpaper'] : ['theme','wallpaper','fonts','taskbar'], detail: 'Οι πραγματικές ρυθμίσεις ανοίγουν στον διαχειριστή εμφάνισης του desktop σου. Η δημιουργία θεμάτων ISO γίνεται στο Build your own theme.' };
}
export async function openHostAppearance(target) {
  const host = await hostAppearance();
  if (!host.targets.includes(target)) throw Error('Αυτή η ρύθμιση δεν υποστηρίζεται στο τρέχον desktop.');
  let file, args;
  if (process.platform === 'win32') {
    file = 'explorer.exe'; args = [{ theme:'ms-settings:themes', wallpaper:'ms-settings:personalization-background', fonts:'ms-settings:fonts', taskbar:'ms-settings:taskbar' }[target]];
  } else if (host.desktop === 'KDE Plasma') {
    file = 'systemsettings'; args = [{ theme:'kcm_lookandfeel',wallpaper:'kcm_wallpaper',fonts:'kcm_fonts',taskbar:'kcm_lookandfeel' }[target]];
  } else if (host.desktop === 'Xfce') {
    file = { theme:'xfce4-appearance-settings',wallpaper:'xfdesktop-settings',fonts:'xfce4-appearance-settings',taskbar:'xfce4-panel' }[target]; args = target === 'taskbar' ? ['--preferences'] : [];
  } else { file='gnome-control-center'; args=['background']; }
  const child = spawn(file, args, { detached:true, stdio:'ignore', windowsHide:false });
  await new Promise((resolve,reject)=>{ child.once('spawn',resolve);child.once('error',reject); }); child.unref();
  return { opened:true };
}
