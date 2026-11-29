// Pinned upstream themes. Native assets are bundled separately on the server.
export const upstreamThemes = [
  {
    "id": "fluent-light",
    "name": "Fluent-Light",
    "desktop": "xfce",
    "dark": false,
    "theme": "Fluent-Light",
    "scheme": null,
    "author": "vinceliuice",
    "url": "https://github.com/vinceliuice/Fluent-gtk-theme",
    "commit": "7a49a464b0188c340101c52965c18190b1c694cf",
    "license": "GPL-3.0",
    "sha256": "d124f15609ddf1bbaa8bceaf80212799339dd1712c496f1ec52de9540492c1f5",
    "scope": "Πραγματικό GTK 3/4 και Xfwm θέμα για Xfce."
  },
  {
    "id": "fluent-dark",
    "name": "Fluent-Dark",
    "desktop": "xfce",
    "dark": true,
    "theme": "Fluent-Dark",
    "scheme": null,
    "author": "vinceliuice",
    "url": "https://github.com/vinceliuice/Fluent-gtk-theme",
    "commit": "7a49a464b0188c340101c52965c18190b1c694cf",
    "license": "GPL-3.0",
    "sha256": "f4a367699770a7cb22e77bcc98dc5421e50a443e784c04f84fb1967158fdb6ce",
    "scope": "Πραγματικό GTK 3/4 και Xfwm θέμα για Xfce."
  },
  {
    "id": "win10-light",
    "name": "Windows 10 Light",
    "desktop": "xfce",
    "dark": false,
    "theme": "Windows 10",
    "scheme": null,
    "author": "B00merang-Project",
    "url": "https://github.com/B00merang-Project/Windows-10",
    "commit": "3a4116603b66a9adcb78f3987d7ea6f01de1cbce",
    "license": "GPL-3.0",
    "sha256": "0c16d02b195c48a5749ca144a65dd8212485aa13cd50830da8ab939d1aa51d4a",
    "scope": "Πραγματικό GTK 2/3 και Xfwm θέμα για Xfce."
  },
  {
    "id": "win10-dark",
    "name": "Windows 10 Dark",
    "desktop": "xfce",
    "dark": true,
    "theme": "Windows-10-Dark",
    "scheme": null,
    "author": "B00merang-Project",
    "url": "https://github.com/B00merang-Project/Windows-10-Dark",
    "commit": "10e4bd54b8ca14f5efb741c891d19090493ff476",
    "license": "GPL-3.0",
    "sha256": "ec77243b6c6285c1748af8d3c68b882f25180920a65f4bcf3eb2fa9ee88d7f0d",
    "scope": "Πραγματικό GTK 2/3 και Xfwm θέμα για Xfce."
  },
  {
    "id": "win11os-light",
    "name": "Win11OS Light",
    "desktop": "kde",
    "dark": false,
    "theme": "Win11OS-light",
    "scheme": "Win11OSLight",
    "author": "yeyushengfan258",
    "url": "https://github.com/yeyushengfan258/Win11OS-kde",
    "commit": "9f021c3e71da7baf59a0614ab858d53b1e455fd5",
    "license": "GPL-3.0",
    "sha256": "ee384ca44446269421afc419580da9a69efb336ae5cbf82769ff0ea32e1a72c3",
    "scope": "Χρώματα και διακόσμηση παραθύρων KDE. Το panel παραμένει Breeze."
  },
  {
    "id": "win11os-dark",
    "name": "Win11OS Dark",
    "desktop": "kde",
    "dark": true,
    "theme": "Win11OS-dark",
    "scheme": "Win11OSDark",
    "author": "yeyushengfan258",
    "url": "https://github.com/yeyushengfan258/Win11OS-kde",
    "commit": "9f021c3e71da7baf59a0614ab858d53b1e455fd5",
    "license": "GPL-3.0",
    "sha256": "65868ff3504d825bdd7a655d88f6d85b5a012b4e0042ea3ce39331492a82b4e6",
    "scope": "Χρώματα και διακόσμηση παραθύρων KDE. Το panel παραμένει Breeze."
  }
];
export const findUpstreamTheme = id => upstreamThemes.find(theme => theme.id === id);
