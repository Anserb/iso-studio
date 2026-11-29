import test from 'node:test';import assert from 'node:assert/strict';
import { appearanceFiles } from '../desktop-appearance.mjs';import { themePresets,parseTheme } from '../theme-model.mjs';
test('composed panels preserve wallpaper sections and emit the selected plugin order',()=>{
 const c={...themePresets[0].customization,taskbar:['clock','launcher','spacer'],menuStyle:'kicker',panelOpacity:'translucent',windowButtons:'left',blur:false,wallpaperPreset:'nature-2'};
 const kde=appearanceFiles('kde','nord',c);const text=kde['/etc/skel/.config/plasma-org.kde.plasma.desktop-appletsrc'];
 assert.match(text,/AppletOrder=3;4;5/);assert.match(text,/\[Applets\]\[3\][\s\S]*?plugin=org.kde.plasma.digitalclock/);assert.match(text,/plugin=org.kde.plasma.kicker\n/);assert.match(text,/\[Wallpaper\]\[org.kde.image\]/);assert(!text.includes('plugin=org.kde.plasma.icontasks'));
 assert.match(kde['/etc/skel/.config/plasmashellrc'],/panelOpacity=2/);assert.match(kde['/etc/skel/.config/kwinrc'],/ButtonsOnLeft=XAI/);assert.match(kde['/etc/skel/.config/kwinrc'],/blurEnabled=false/);
 const xfce=appearanceFiles('xfce','nord',c)['/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml'];assert.match(xfce,/plugin-1" type="string" value="clock"/);assert(!xfce.includes('value="tasklist"'));
 assert.deepEqual(parseTheme({...themePresets[0],customization:c}).customization.taskbar,c.taskbar);
 for(const patch of [{taskbar:['clock','clock']},{taskbar:['evil\nexec']},{menuStyle:'$(id)'},{panelOpacity:'2\nexec'},{windowButtons:'a\nb'},{blur:'false'}])assert.throws(()=>parseTheme({...themePresets[0],customization:{...c,...patch}}));
});
