(() => {
  'use strict';
  const fontsBase = new URL('fonts/', document.currentScript.src);
  const fontFamily = 'HaibeiFont';
  const page = document.body.dataset.page;
  const defaultText = '山海之间，清风入怀。\n一笔一画，慢慢成形。';
  const $ = id => document.getElementById(id);
  let covered = new Set();
  let coverageReady = false;
  let fontState = 'loading';
  const usesTimes = char => /^[\x20-\x7E\p{Script=Latin}\p{Decimal_Number}]$/u.test(char);

  function showCoverage() {
    if (!coverageReady) return;
    const entered = [...new Set(Array.from($('preview-input').value))].filter(char => !/\s/u.test(char));
    const missing = entered.filter(char => !covered.has(char) && !usesTimes(char));
    const message = $('coverage-status');
    message.dataset.warning = String(missing.length > 0);
    if (!entered.length) {
      message.textContent = '写几个字，看看它们的样子。';
    } else if (missing.length) {
      message.textContent = `未收录 ${missing.length} 个不同字符：${missing.slice(0, 20).join(' ')}${missing.length > 20 ? ' …' : ''}。这些字符由设备字体回退显示。`;
    } else if (fontState === 'ready') {
      message.textContent = '中文使用海贝字体，英文和数字使用 Times New Roman。';
    } else if (fontState === 'failed') {
      message.textContent = '中文字体加载失败，当前为设备回退字体；英文和数字使用 Times New Roman。';
    } else {
      message.textContent = '海贝字体正在加载，英文和数字使用 Times New Roman。';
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

  async function loadSiteFont() {
    try {
      const faces = await document.fonts.load(`400 24px "${fontFamily}"`, '海贝字体');
      if (!faces.length || faces.some(face => face.status !== 'loaded')) throw new Error('Font face unavailable');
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
      }
    }
  }

  async function init() {
    if (page === 'fonts') bindPreview();
    const fontLoading = loadSiteFont();
    if (page === 'fonts') {
      try {
        const face = await loadJson(new URL('manifest.json?typography=unified', fontsBase));
        if (face.family !== fontFamily || !face.coverage) throw new Error('Invalid font manifest');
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
      } catch (error) {
        $('coverage-status').textContent = '暂时无法核对字库覆盖，请刷新重试。';
      }
    }
    await fontLoading;
  }
  init();
})();
