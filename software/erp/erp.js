(function () {
  'use strict';

  var button = document.getElementById('downloadErp');
  var status = document.getElementById('downloadStatus');
  
  button.addEventListener('click', async function (event) {
    event.preventDefault();
    if (button.getAttribute('aria-busy') === 'true') return;
    button.setAttribute('aria-busy', 'true');
    status.textContent = document.documentElement.lang === 'en' ? 'Finding the latest Windows installer…' : 'جارٍ البحث عن أحدث إصدار…';
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 15000);
    try {
      // Resolve on each click: release asset filenames contain the version number.
      var response = await fetch('https://api.github.com/repos/MohamedFadlala/erp-releases/releases/latest', {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Release lookup failed');
      var release = await response.json();
      var installer = (release.assets || []).find(function (asset) {
        return /^Holool-ERP-Enterprise-Setup-.*\.exe$/i.test(asset.name) && asset.state === 'uploaded';
      });
      if (!installer) throw new Error('Windows installer unavailable');
      var url = new URL(installer.browser_download_url);
      if (url.origin !== 'https://github.com' || !url.pathname.startsWith('/MohamedFadlala/erp-releases/releases/download/') || !url.pathname.toLowerCase().endsWith('.exe')) {
        throw new Error('Invalid installer URL');
      }
      status.textContent = document.documentElement.lang === 'en' ? 'Downloading ' + release.tag_name + '. If the download does not start, try again.' : 'جارٍ تنزيل الإصدار ' + release.tag_name + '…';
      window.location.assign(url.href);
    } catch (error) {
      status.textContent = document.documentElement.lang === 'en' ? 'Could not retrieve the installer. Please try again shortly.' : 'تعذّر التنزيل. حاول مجدداً أو تواصل معنا.';
    } finally {
      clearTimeout(timeout);
      
      button.removeAttribute('aria-busy');
    }
  });
})();
