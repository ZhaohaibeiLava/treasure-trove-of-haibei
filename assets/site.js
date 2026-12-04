(() => {
  'use strict';
  const scriptUrl = document.currentScript.src;
  const fontsBase = new URL('fonts/', scriptUrl);
  const catalogUrl = new URL('manifest.json', fontsBase);
  const page = document.body.dataset.page;
  const loadedFonts = new Map();
  let catalog;
  let version;
  let versionRequest = 0;
  let fontReady = false;
  let fontFailed = false;
  let selectedLevel = 'all';
  let pageNumber = 1;
  const pageSize = 120;
  const defaultText = '山海之间，琥珀微光。\n一笔一画，慢慢成形。';
  const $ = id => document.getElementById(id);
  const uniqueCharacters = text => [...new Set(Array.from(text))];
  const bytesLabel = bytes => bytes ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : '';
  const fontUrl = name => new URL(name, fontsBase).href;

  async function loadFont(face) {
    if (!loadedFonts.has(face.id)) {
      const loading = (async () => {
        const font = new FontFace(face.cssFamily, `url("${fontUrl(face.webfont)}") format("${face.format}")`, {weight:'400',style:'normal',display:'swap'});
        await font.load();
        document.fonts.add(font);
        return font;
      })();
      loadedFonts.set(face.id, loading);
    }
    try {
      return await loadedFonts.get(face.id);
    } catch (error) {
      loadedFonts.delete(face.id);
      throw error;
    }
  }

  function setFamily(face) {
    document.documentElement.style.setProperty('--haibei', `"${face.cssFamily}", "Songti SC", SimSun, serif`);
  }

  function showCoverage() {
    if (!version) return;
    const entered = uniqueCharacters($('preview-input').value).filter(char => !/\s/u.test(char));
    const covered = new Set(Array.from(version.characters));
    const missing = entered.filter(char => !covered.has(char));
    const message = $('coverage-status');
    message.dataset.warning = String(missing.length > 0);
    if (!entered.length) {
      message.textContent = '写几个字，看看它们的样子。';
    } else if (missing.length) {
      const sample = missing.slice(0, 20).join(' ');
      message.textContent = `未收录 ${missing.length} 个不同字符：${sample}${missing.length > 20 ? ' …' : ''}。这些字符由设备字体回退显示。`;
    } else {
      message.textContent = fontReady ? '输入的文字均已收录，正在使用海贝字体显示。' : fontFailed ? '输入的文字均在所选字库中；字体加载失败，当前为设备回退字体。' : '输入的文字均在所选字库中；正在等待字体加载。';
    }
  }

  function inventoryCharacters() {
    let chars;
    if (selectedLevel === '1') chars = Array.from(version.level1);
    else if (selectedLevel === '2') chars = Array.from(version.level2);
    else if (selectedLevel === 'punctuation') chars = Array.from(version.punctuation);
    else chars = Array.from(version.characters).filter(char => !/\s/u.test(char));
    const query = uniqueCharacters($('glyph-search').value.trim());
    if (query.length) {
      const wanted = new Set(query);
      chars = chars.filter(char => wanted.has(char));
    }
    return chars;
  }

  function renderInventory() {
    if (!version) return;
    const chars = inventoryCharacters();
    const totalPages = Math.max(1, Math.ceil(chars.length / pageSize));
    pageNumber = Math.min(Math.max(1, pageNumber), totalPages);
    const start = (pageNumber - 1) * pageSize;
    const displayed = chars.slice(start, start + pageSize);
    const fragment = document.createDocumentFragment();
    const composed = new Set(Array.from(version.composed));
    if (!displayed.length) {
      const empty = document.createElement('p');
      empty.className = 'glyph-empty';
      empty.textContent = '当前范围没有匹配的字。试试其他分级，或清空搜索。';
      fragment.append(empty);
    }
    displayed.forEach(char => {
      const cell = document.createElement('div');
      cell.className = 'glyph-cell';
      cell.setAttribute('role', 'img');
      const code = `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
      cell.setAttribute('aria-label', `${char}，${code}${composed.has(char) ? '，另行补绘' : ''}`);
      const glyph = document.createElement('span');
      glyph.className = 'glyph-character';
      glyph.textContent = char;
      glyph.setAttribute('aria-hidden', 'true');
      const caption = document.createElement('span');
      caption.className = 'glyph-code';
      caption.textContent = code;
      caption.setAttribute('aria-hidden', 'true');
      cell.append(glyph, caption);
      if (composed.has(char)) {
        const marker = document.createElement('span');
        marker.className = 'glyph-composed';
        marker.textContent = '补绘';
        marker.setAttribute('aria-hidden', 'true');
        cell.append(marker);
      }
      fragment.append(cell);
    });
    $('glyph-grid').replaceChildren(fragment);
    $('inventory-count').textContent = chars.length ? `共 ${chars.length} 字 · 本页 ${start + 1}–${start + displayed.length}` : '共 0 字';
    const options = document.createDocumentFragment();
    for (let index = 1; index <= totalPages; index++) {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = String(index);
      option.selected = index === pageNumber;
      options.append(option);
    }
    $('page-select').replaceChildren(options);
    $('page-select').disabled = totalPages <= 1;
    $('page-count').textContent = `/ ${totalPages}`;
    $('page-previous').disabled = pageNumber === 1;
    $('page-next').disabled = pageNumber === totalPages;
  }

  async function setVersion(id) {
    const selected = catalog.versions.find(face => face.id === id);
    if (!selected) return;
    version = selected;
    const request = ++versionRequest;
    fontReady = false;
    fontFailed = false;
    setFamily(version);
    $('font-load-status').textContent = `正在加载海贝字体 v${version.id}…`;
    $('font-load-status').dataset.error = 'false';
    pageNumber = 1;
    showCoverage();
    renderInventory();
    try {
      await loadFont(selected);
      if (request !== versionRequest) return;
      fontReady = true;
      $('font-load-status').textContent = `海贝字体 v${version.id} · ${version.hanziCount} 汉字＋${version.punctuationCount} 标点`;
      showCoverage();
    } catch (error) {
      if (request !== versionRequest) return;
      fontFailed = true;
      $('font-load-status').textContent = '字体未能加载，当前显示设备回退字体。请刷新重试；下方 TTF 仍可直接下载。';
      $('font-load-status').dataset.error = 'true';
      showCoverage();
    }
  }

  function initDownloads() {
    document.querySelectorAll('[data-download]').forEach(link => {
      const face = catalog.versions.find(item => item.id === link.dataset.download);
      const format = link.dataset.format;
      if (!face || !face[format]) return;
      link.href = fontUrl(face[format]);
      link.download = format === 'ttf' ? 'HaibeiFont.ttf' : face.id === '0.6' ? 'HaibeiFont.zip' : `HaibeiFont-v${face.id}.zip`;
    });
    document.querySelectorAll('[data-file-meta]').forEach(node => {
      const face = catalog.versions.find(item => item.id === node.dataset.fileMeta);
      if (!face) return;
      node.textContent = `${face.ttfBytes ? `${bytesLabel(face.ttfBytes)} TTF · ` : ''}ZIP 内含字体与来源说明`;
    });
  }

  function bindPreview() {
    $('font-version').disabled = false;
    $('font-size').disabled = false;
    $('reset-preview').disabled = false;
    $('glyph-search').disabled = false;
    $('font-version').addEventListener('change', event => setVersion(event.target.value));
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
    document.querySelectorAll('[data-sample]').forEach(button => {
      button.addEventListener('click', () => {
        $('preview-input').value = button.dataset.sample.replace(/\\n/g, '\n');
        showCoverage();
      });
    });
    $('glyph-search').addEventListener('input', () => {pageNumber = 1; renderInventory();});
    document.querySelectorAll('[data-level]').forEach(button => {
      button.addEventListener('click', () => {
        selectedLevel = button.dataset.level;
        document.querySelectorAll('[data-level]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        pageNumber = 1;
        renderInventory();
      });
    });
    $('page-previous').addEventListener('click', () => {pageNumber--; renderInventory();});
    $('page-next').addEventListener('click', () => {pageNumber++; renderInventory();});
    $('page-select').addEventListener('change', event => {pageNumber = Number(event.target.value); renderInventory();});
  }

  async function init() {
    try {
      const response = await fetch(catalogUrl);
      if (!response.ok) throw new Error(`Font catalog: ${response.status}`);
      const manifest = await response.json();
      if (!manifest.versions || !Object.keys(manifest.versions).length) throw new Error('Invalid font manifest');
      catalog = {versions: await Promise.all(Object.entries(manifest.versions).map(async ([key, face]) => {
        const coverageResponse = await fetch(new URL(face.coverage, fontsBase));
        if (!coverageResponse.ok) throw new Error(`Coverage file: ${coverageResponse.status}`);
        const coverage = await coverageResponse.json();
        const text = field => Array.isArray(coverage[field]) ? coverage[field].join('') : coverage[field] || '';
        return {...face, id:key.replace(/^v/, ''),cssFamily:face.family,format:face.webfontFormat,characters:text('characters'),level1:text('level1'),level2:text('level2'),punctuation:text('punctuation'),composed:text('composed')};
      }))};
      if (page === 'home') {
        const full = catalog.versions.find(face => face.id === '0.6');
        setFamily(full);
        await loadFont(full);
        return;
      }
      if (page === 'fonts') {
        initDownloads();
        bindPreview();
        await setVersion($('font-version').value);
      }
    } catch (error) {
      if (page === 'fonts') {
        $('font-load-status').textContent = '字库暂未加载成功，当前为设备字体。请刷新重试，或直接下载 TTF。';
        $('font-load-status').dataset.error = 'true';
        $('inventory-count').textContent = '字表暂不可用，请刷新重试。';
        $('coverage-status').textContent = '当前预览尚未使用海贝字体。';
      }
    }
  }
  init();
})();
