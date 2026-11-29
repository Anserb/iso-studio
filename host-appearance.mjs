import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { access } from 'node:fs/promises';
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
    if (desktop === 'KDE Plasma') {
      for (const executable of ['kreadconfig6','kreadconfig5']) {
        try { mode = (await run(executable, ['--file','kdeglobals','--group','General','--key','ColorScheme'], { timeout: 5000 })).stdout.trim(); break; } catch { }
      }
    }
  } catch { }
  let targets = desktop === 'Άγνωστο desktop' ? [] : desktop === 'GNOME' ? ['theme','wallpaper'] : ['theme','wallpaper','fonts','taskbar'];
  if (desktop === 'KDE Plasma') {
    targets = ['theme','fonts'];
    const paths = ['/usr/lib/x86_64-linux-gnu/qt6/plugins/plasma/kcms/systemsettings/kcm_wallpaper.so','/usr/lib64/qt6/plugins/plasma/kcms/systemsettings/kcm_wallpaper.so'];
    if ((await Promise.all(paths.map(path=>access(path).then(()=>true,()=>false)))).some(Boolean)) targets.push('wallpaper');
  }
  return { platform:'Linux', desktop, mode, targets, detail: desktop === 'KDE Plasma'
    ? 'Οι ρυθμίσεις ανοίγουν στο KDE. Για τη γραμμή εργασιών ή την ταπετσαρία, μπορείς επίσης να κάνεις δεξί κλικ στο αντίστοιχο σημείο του desktop. Τα θέματα ISO παραμένουν ξεχωριστά.'
    : 'Οι ρυθμίσεις ανοίγουν στον διαχειριστή εμφάνισης του συστήματος. Τα θέματα που ετοιμάζεις για το ISO παραμένουν ξεχωριστά.' };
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
