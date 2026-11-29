const releaseStatus = document.querySelector('#release-list-status');
const releaseList = document.querySelector('#release-list');
const latestRelease = document.querySelector('#latest-release');
const releaseDate = new Intl.DateTimeFormat('el-GR', { dateStyle: 'long', timeZone: 'Europe/Athens' });

async function showReleases() {
  releaseStatus.textContent = 'Φόρτωση εκδόσεων…';
  try {
    const response = await fetch('/api/releases');
    if (!response.ok) throw new Error('Releases unavailable');
    const { releases } = await response.json();
    const latest = releases.find(release => !release.prerelease);
    if (latest) {
      const link = document.createElement('a');
      link.href = latest.url;
      link.textContent = latest.tag;
      latestRelease.replaceChildren('Πιο πρόσφατη σταθερή έκδοση ', link, ' · ', releaseDate.format(new Date(latest.published)));
      latestRelease.hidden = false;
    }
    for (const release of releases) {
      const item = document.createElement('li');
      const title = document.createElement('a');
      title.href = release.url;
      title.textContent = (release.title === release.tag ? release.tag : release.title + ' · ' + release.tag) + ' ↗';
      const date = document.createElement('time');
      date.dateTime = release.published;
      date.textContent = releaseDate.format(new Date(release.published));
      item.append(title, date);
      if (release.prerelease) {
        const label = document.createElement('span');
        label.textContent = 'Δοκιμαστική έκδοση';
        item.append(label);
      }
      releaseList.append(item);
    }
    releaseStatus.textContent = releases.length ? '' : 'Δεν υπάρχουν ακόμη δημοσιευμένες εκδόσεις.';
  } catch {
    releaseStatus.textContent = 'Η λίστα εκδόσεων δεν φορτώθηκε. Μπορείς να τη δεις στο GitHub.';
  }
}

void showReleases();
