(() => {
  'use strict';
  const fontsBase = new URL('fonts/', document.currentScript.src);
  const page = document.body.dataset.page;
  const defaultText = '山海之间，清风入怀。\n一笔一画，慢慢成形。';
  const $ = id => document.getElementById(id);
  let covered = new Set();
  let coverageReady = false;
  let fontState = 'loading';

  function showCoverage() {
    if (!coverageReady) return;
    const entered = [...new Set(Array.from($('preview-input').value))].filter(char => !/\s/u.test(char));
    const missing = entered.filter(char => !covered.has(char));
    const message = $('coverage-status');
    message.dataset.warning = String(missing.length > 0);
    if (!entered.length) {
      message.textContent = '写几个字，看看它们的样子。';
    } else if (missing.length) {
      message.textContent = `未收录 ${missing.length} 个不同字符：${missing.slice(0, 20).join(' ')}${missing.length > 20 ? ' …' : ''}。这些字符由设备字体回退显示。`;
    } else if (fontState === 'ready') {
      message.textContent = '输入的文字均已收录，正在使用海贝字体显示。';
    } else if (fontState === 'failed') {
      message.textContent = '输入的文字均已收录；字体加载失败，当前为设备回退字体。';
    } else {
      message.textContent = '输入的文字均已收录，正在等待字体加载。';
    }
  }

  function bindPreview() {
    $('font-size').disabled = false;
    $('reset-preview').disabled = false;
    $('preview-input').addEventListener('input', showCoverage);
    $('font-size').addEventListener('input', event => {
      const size = event.target.value;
      $('font-size-value').value = size;
      $('preview-input').style.setProperty('--preview-size', `${size}px`);
    });
    $('reset-preview').addEventListener('click', () => {
      $('preview-input').value = defaultText;
      $('font-size').value = '56';
      $('font-size-value').value = '56';
      $('preview-input').style.setProperty('--preview-size', '56px');
      showCoverage();
    });
    document.querySelectorAll('[data-sample]').forEach(button => button.addEventListener('click', () => {
      $('preview-input').value = button.dataset.sample.replace(/\\n/g, '\n');
      showCoverage();
    }));
  }

  async function loadJson(url) {
    const response = await fetch(url, {cache:'no-cache'});
    if (!response.ok) throw new Error(`Font resource: ${response.status}`);
    return response.json();
  }

  async function init() {
    if (page === 'fonts') bindPreview();
    try {
      const face = await loadJson(new URL('manifest.json?layout=clean', fontsBase));
      if (!face.webfont || !face.family || !face.coverage) throw new Error('Invalid font manifest');
      if (page === 'fonts') {
        const coverage = await loadJson(new URL(face.coverage, fontsBase));
        if (!Array.isArray(coverage.characters)) throw new Error('Invalid coverage');
        covered = new Set(coverage.characters);
        coverageReady = true;
        showCoverage();
        document.querySelectorAll('[data-format]').forEach(link => {
          const format = link.dataset.format;
          link.href = new URL(face[format], fontsBase).href;
          link.download = format === 'ttf' ? 'HaibeiFont.ttf' : 'HaibeiFont.zip';
        });
        const megabytes = bytes => (bytes / 1024 / 1024).toFixed(1);
        if (face.ttfBytes && face.zipBytes) $('download-meta').textContent = `TTF ${megabytes(face.ttfBytes)} MB · ZIP ${megabytes(face.zipBytes)} MB`;
      }
      document.documentElement.style.setProperty('--haibei', `"${face.family}", "Songti SC", SimSun, serif`);
      const font = new FontFace(face.family, `url("${new URL(face.webfont, fontsBase).href}") format("${face.webfontFormat}")`, {weight:'400',style:'normal',display:'swap'});
      await font.load();
      document.fonts.add(font);
      fontState = 'ready';
      if (page === 'fonts') {
        $('font-load-status').textContent = '海贝字体已加载';
        showCoverage();
      }
    } catch (error) {
      fontState = 'failed';
      if (page === 'fonts') {
        $('font-load-status').textContent = '字体未能加载，当前显示设备字体。请刷新重试，或直接下载 TTF。';
        $('font-load-status').dataset.error = 'true';
        if (coverageReady) showCoverage();
        else $('coverage-status').textContent = '暂时无法核对字库覆盖，当前预览尚未使用海贝字体。';
      }
    }
  }
  init();
})();
