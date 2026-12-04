/* A standalone colour studio. Personal inspiration answers stay in page memory. */
(() => {
  'use strict';
  if (document.body.dataset.page !== 'gradients') return;
  const C = window.HaibeiGradientCore;
  const data = window.HAIBEI_GRADIENT_DATA;
  const $ = id => document.getElementById(id);
  const canvas = $('gradient-canvas');
  if (!C || !data || !canvas?.getContext) return;
  const assetBase = new URL('./', document.currentScript.src);
  const context = canvas.getContext('2d');
  if (!context) return;

  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const english = (text, className) => {
    const node = create('span', className, text);
    node.lang = 'en';
    return node;
  };
  const label = (item, name = false) => !name && item?.id === 'token' ? '工作室推荐'
    : item?.[name ? 'nameZh' : 'labelZh'] || item?.[name ? 'name' : 'label'] || '';
  const colorByHex = new Map(data.colors.map(color => [C.hex(color.hex), color]));
  const styleById = new Map(data.styles.map(style => [style.id, style]));
  const groupById = new Map(data.groups.map(group => [group.id, group]));
  const allPresets = [...data.presets, ...(data.recommendationPresets || [])];
  const presetById = new Map(allPresets.map(preset => [preset.id, preset]));
  const defaultPreset = presetById.get(data.defaultPresetId) || data.presets[0];
  const defaultDesign = () => C.design({colors: [...defaultPreset.colors], midpoint: 50});
  const params = new URLSearchParams(location.search);
  let state = C.design({colors: (params.get('colors') || '').split('-'), midpoint: params.get('midpoint') ?? 50}) || defaultDesign();
  const initialAngle = Number(params.get('angle') ?? 90);
  let angle = Number.isFinite(initialAngle) ? Math.round(Math.max(0, Math.min(360, initialAngle))) : 90;
  const modelConfigs = {
    dress: {label: '连衣裙', filename: 'Dress', sourcePath: 'model.jpg', maskPath: 'model-mask.png', retouchPath: 'dress-label-retouch.png', retouchRect: [32, 1456, 210, 44], width: 1024, height: 1535, cropTop: 240, gradientY: [238, 1465], description: '从领口到裙摆'},
    bag: {label: '包袋', filename: 'Bag', sourcePath: 'bag-model.webp', maskPath: 'bag-mask.svg', width: 900, height: 1125, gradientY: [170, 970], description: '从包身上方到底部'}
  };
  const isObjectView = kind => Object.hasOwn(modelConfigs, kind);
  const models = new Map(Object.entries(modelConfigs).map(([kind, config]) => [kind, {config, promise: null, preview: null, full: null, error: false}]));
  let previewKind = isObjectView(params.get('view')) ? params.get('view') : 'card';
  let activeStop = 0;
  let family = data.groups[0].id;
  let presetStyle = 'all';
  let frame = 0;
  let exportBusy = false;
  const effectiveAngle = () => isObjectView(previewKind) ? 180 : angle;
  const names = () => state.colors.length === 2 ? ['起点', '终点'] : ['起点', '中段', '终点'];
  const matches = (preset, value = state) => preset.colors.length === value.colors.length
    && (value.colors.length === 2 || value.midpoint === 50)
    && preset.colors.every((color, index) => C.hex(color) === value.colors[index]);
  const currentName = (value = state) => label(allPresets.find(preset => matches(preset, value)), true) || '自定义渐变';
  const caption = (value = state) => value.colors.map(hex => {
    const color = colorByHex.get(hex);
    return color ? `${label(color)}${color.estimated ? ' ≈' : ''}` : hex;
  }).join(' → ');
  const status = message => { $('gradient-status').textContent = message; };

  function designParams() {
    const query = new URLSearchParams();
    query.set('colors', state.colors.map(color => color.slice(1)).join('-'));
    if (state.colors.length === 3 && state.midpoint !== 50) query.set('midpoint', String(state.midpoint));
    query.set('angle', String(angle));
    if (previewKind !== 'card') query.set('view', previewKind);
    return query;
  }
  function shareUrl() {
    const url = new URL(location.href);
    url.search = designParams().toString();
    url.hash = '';
    return url.href;
  }
  function syncUrl() {
    try { history.replaceState(null, '', `${location.pathname}?${designParams()}${location.hash}`); }
    catch { /* The editor and explicit sharing still work when History API is unavailable. */ }
  }

  function renderStops() {
    const container = $('gradient-stops');
    if (container.children.length === state.colors.length) return;
    container.replaceChildren();
    state.colors.forEach((color, index) => {
      const button = create('button', 'gradient-stop');
      button.type = 'button';
      button.dataset.gradientStop = String(index);
      const swatch = create('span', 'gradient-stop-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      button.append(swatch, create('span', 'gradient-stop-label'), english('', 'gradient-stop-hex'));
      container.append(button);
    });
  }
  function syncSelection() {
    renderStops();
    const stopNames = names();
    $('gradient-stops').classList.toggle('is-two', state.colors.length === 2);
    $('gradient-stops').querySelectorAll('[data-gradient-stop]').forEach(button => {
      const index = Number(button.dataset.gradientStop);
      button.setAttribute('aria-pressed', String(index === activeStop));
      button.setAttribute('aria-label', `编辑${stopNames[index]}颜色 ${state.colors[index]}`);
      button.querySelector('.gradient-stop-swatch').style.backgroundColor = state.colors[index];
      button.querySelector('.gradient-stop-label').textContent = `${String(index + 1).padStart(2, '0')} / ${stopNames[index]}`;
      button.querySelector('.gradient-stop-hex').textContent = state.colors[index];
    });
    $('gradient-bar').style.background = C.cssGradient(state, 90);
    $('gradient-bar').setAttribute('aria-label', `从起点到终点：${state.colors.join(' → ')}`);
    $('gradient-middle-field').hidden = state.colors.length !== 3;
    $('gradient-balance').value = String(state.midpoint);
    $('gradient-balance-value').textContent = `${state.midpoint}%`;
    $('gradient-angle').value = String(effectiveAngle());
    $('gradient-angle').disabled = isObjectView(previewKind);
    $('gradient-angle-value').textContent = `${effectiveAngle()}°${isObjectView(previewKind) ? ' · 由上至下' : ''}`;
    document.querySelectorAll('[name="gradient-count"]').forEach(radio => { radio.checked = Number(radio.value) === state.colors.length; });
    document.querySelectorAll('button[data-preview-kind]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.previewKind === previewKind)));
    $('gradient-stage').dataset.previewKind = previewKind;
    $('gradient-native-colour').value = state.colors[activeStop];
    $('gradient-hex').value = state.colors[activeStop];
    $('gradient-editing-help').textContent = `正在编辑${stopNames[activeStop]}。点选下方色块，或输入你自己的 HEX 色号。`;
    document.querySelectorAll('[data-gradient-colour]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.gradientColour === state.colors[activeStop])));
    document.querySelectorAll('[data-gradient-preset]').forEach(button => {
      const preset = presetById.get(button.dataset.gradientPreset);
      button.setAttribute('aria-pressed', String(Boolean(preset && matches(preset))));
    });
    $('gradient-name').textContent = currentName();
    $('gradient-stop-caption').textContent = caption();
    const model = models.get(previewKind);
    canvas.setAttribute('aria-label', model
      ? `${model.config.label}渐变效果示意，${model.config.description}：${caption()}。`
      : `${state.colors.length} 色渐变色卡：${caption()}，方向 ${angle} 度。`);
    canvas.setAttribute('aria-busy', String(Boolean(model && !model.preview && !model.error)));
    $('gradient-css').value = `background: ${C.cssGradient(state, effectiveAngle())};`;
    $('gradient-share-link').value = shareUrl();
    $('gradient-export').disabled = exportBusy || Boolean(model && !model.preview);
  }

  function linearGradient(ctx, x, y, width, height, value, degrees) {
    const radians = degrees * Math.PI / 180;
    const dx = Math.sin(radians);
    const dy = -Math.cos(radians);
    const span = Math.abs(width * dx) + Math.abs(height * dy);
    const cx = x + width / 2;
    const cy = y + height / 2;
    const gradient = ctx.createLinearGradient(cx - dx * span / 2, cy - dy * span / 2, cx + dx * span / 2, cy + dy * span / 2);
    value.colors.forEach((color, index) => gradient.addColorStop(index === 0 ? 0 : index === value.colors.length - 1 ? 1 : value.midpoint / 100, color));
    return gradient;
  }
  function paintCard(target, value, degrees) {
    target.width = 1200;
    target.height = 900;
    const ctx = target.getContext('2d');
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.fillStyle = linearGradient(ctx, 52, 52, 1096, 650, value, degrees);
    ctx.fillRect(52, 52, 1096, 650);
    const column = 1096 / value.colors.length;
    ctx.textBaseline = 'middle';
    ctx.font = '28px "Times New Roman", Times, serif';
    value.colors.forEach((color, index) => {
      const x = 52 + column * index;
      ctx.fillStyle = color;
      ctx.fillRect(x, 751, 25, 25);
      ctx.fillStyle = '#263C49';
      ctx.fillText(color, x + 42, 765);
    });
    ctx.strokeStyle = '#CFD5D4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(52, 814);
    ctx.lineTo(1148, 814);
    ctx.stroke();
    ctx.fillStyle = '#64737B';
    ctx.font = '19px "Times New Roman", Times, serif';
    ctx.fillText('HAIBEI / COLOUR STUDY', 52, 851);
    ctx.textAlign = 'right';
    ctx.fillText(`${degrees}°${value.colors.length === 3 ? `  /  ${value.midpoint}%` : ''}`, 1148, 851);
    ctx.textAlign = 'left';
  }
  function paintModel(target, pixels, value) {
    target.width = pixels.width;
    target.height = pixels.height;
    const ctx = target.getContext('2d');
    const painted = C.paint(pixels.base, pixels.mask, pixels.width, pixels.height, value, pixels.range);
    ctx.putImageData(new ImageData(painted, pixels.width, pixels.height), 0, 0);
  }
  function draw() {
    if (previewKind === 'card') paintCard(canvas, state, angle);
    else {
      const model = models.get(previewKind);
      if (model?.preview) {
        paintModel(canvas, model.preview, state);
        return;
      }
      canvas.width = 512;
      canvas.height = model?.config.width ? Math.round(512 * (model.config.height - (model.config.cropTop ?? 0)) / model.config.width) : 512;
      context.fillStyle = '#EFEFE8';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#64737B';
      context.font = '20px "HaibeiFont", "Times New Roman", serif';
      context.textAlign = 'center';
      const name = model?.config.label || '物件';
      context.fillText(model?.error ? `预览暂未加载，请重新选择${name}` : `正在准备${name}预览…`, canvas.width / 2, canvas.height / 2);
      context.textAlign = 'left';
    }
  }
  function scheduleDraw() {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }
  function image(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Preview image unavailable'));
      img.src = new URL(path, assetBase).href;
    });
  }
  function pixelData(baseImage, maskImage, width, config, retouchImage) {
    const cropTop = config.cropTop ?? 0;
    const sourceHeight = config.height - cropTop;
    const height = Math.round(sourceHeight * width / config.width);
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(baseImage, 0, cropTop, config.width, sourceHeight, 0, 0, width, height);
    if (retouchImage) {
      const [x, y, patchWidth, patchHeight] = config.retouchRect;
      ctx.drawImage(retouchImage, x * width / config.width, (y - cropTop) * height / sourceHeight,
        patchWidth * width / config.width, patchHeight * height / sourceHeight);
    }
    const base = ctx.getImageData(0, 0, width, height).data;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(maskImage, 0, cropTop, config.width, sourceHeight, 0, 0, width, height);
    const mask = ctx.getImageData(0, 0, width, height).data;
    return {base, mask, width, height, range: config.gradientY.map(y => (y - cropTop) * height / sourceHeight)};
  }
  async function ensureModel(kind) {
    const model = models.get(kind);
    if (!model || model.preview) return;
    if (model.promise) return model.promise;
    const {config} = model;
    model.error = false;
    if (previewKind === kind) syncSelection();
    model.promise = Promise.resolve().then(() => {
      if (!(config.width > 0 && config.height > 0) || !Array.isArray(config.gradientY) || config.gradientY.length !== 2
        || config.gradientY.some(y => !Number.isFinite(y)) || config.gradientY[0] >= config.gradientY[1]) throw new Error('Preview configuration unavailable');
      if (!Number.isInteger(config.cropTop ?? 0) || (config.cropTop ?? 0) < 0 || (config.cropTop ?? 0) >= config.height) throw new Error('Preview crop unavailable');
      if (config.retouchPath) {
        const rect = config.retouchRect;
        if (!Array.isArray(rect) || rect.length !== 4 || rect.some(value => !Number.isInteger(value))
          || rect[0] < 0 || rect[1] < 0 || rect[2] <= 0 || rect[3] <= 0
          || rect[0] + rect[2] > config.width || rect[1] + rect[3] > config.height) throw new Error('Preview retouch unavailable');
      }
      return Promise.all([image(config.sourcePath), image(config.maskPath), config.retouchPath ? image(config.retouchPath) : null]);
    }).then(([base, mask, retouch]) => {
      if (base.naturalWidth !== config.width || base.naturalHeight !== config.height || mask.naturalWidth !== config.width || mask.naturalHeight !== config.height) throw new Error('Unexpected preview image dimensions');
      if (retouch && (retouch.naturalWidth !== config.retouchRect[2] || retouch.naturalHeight !== config.retouchRect[3])) throw new Error('Unexpected retouch image dimensions');
      const preview = pixelData(base, mask, Math.min(512, config.width), config, retouch);
      const full = pixelData(base, mask, config.width, config, retouch);
      model.preview = preview;
      model.full = full;
      if (previewKind === kind) {
        syncSelection();
        scheduleDraw();
        status(`${config.label}预览已就绪。你仍可继续调整每个颜色。`);
      }
    }).catch(() => {
      model.error = true;
      model.promise = null;
      if (previewKind === kind) {
        syncSelection();
        scheduleDraw();
        status(`${config.label}预览暂时无法加载。可重新选择${config.label}重试，或切换色卡继续调色和导出。`);
      }
    });
    return model.promise;
  }

  function update(value, message = '配色已更新。可以继续调整，也可以带走这组颜色。') {
    const next = C.design(value);
    if (!next) return;
    state = next;
    activeStop = Math.min(activeStop, state.colors.length - 1);
    $('gradient-hex-error').textContent = '';
    $('gradient-hex').removeAttribute('aria-invalid');
    syncSelection();
    syncUrl();
    scheduleDraw();
    status(message);
  }
  function filterButton(text, datasetKey, value, pressed) {
    const button = create('button', 'gradient-filter', text);
    button.type = 'button';
    button.dataset[datasetKey] = value;
    button.setAttribute('aria-pressed', String(pressed));
    return button;
  }
  function option(select, value, text) {
    const node = create('option', '', text);
    node.value = value;
    select.append(node);
  }
  function renderFilters() {
    const families = $('gradient-family-filters');
    families.replaceChildren();
    data.groups.forEach(group => families.append(filterButton(label(group), 'gradientFamily', group.id, group.id === family)));
    const styles = $('gradient-preset-filters');
    styles.replaceChildren(filterButton('全部配色', 'gradientStyle', 'all', true));
    data.styles.forEach(style => styles.append(filterButton(label(style), 'gradientStyle', style.id, false)));
    const libraryStyle = $('gradient-library-style');
    libraryStyle.replaceChildren();
    option(libraryStyle, 'all', '全部风格');
    data.styles.forEach(style => option(libraryStyle, style.id, label(style)));
    const presetFamily = $('gradient-preset-family');
    presetFamily.replaceChildren();
    option(presetFamily, 'all', '全部色系');
    data.groups.forEach(group => option(presetFamily, group.id, label(group)));
  }
  function familyHeading(familyId) {
    const heading = create('h3', 'gradient-family-heading');
    heading.append(create('span', '', label(groupById.get(familyId))), create('small', '', '由浅到深'));
    return heading;
  }
  function renderLibrary() {
    const style = $('gradient-library-style').value;
    const query = $('gradient-colour-search').value.trim().toLocaleLowerCase();
    const colors = C.sortColors(data.colors.filter(color => color.family === family
      && (style === 'all' || color.styles.includes(style))
      && (!query || `${color.labelZh || ''} ${color.label || ''} ${color.hex}`.toLocaleLowerCase().includes(query))), data.groups);
    $('gradient-colour-count').textContent = `${colors.length} 个颜色`;
    const container = $('gradient-colours');
    container.replaceChildren();
    if (!colors.length) container.append(create('p', 'gradient-empty', '这个色系里暂时没有匹配颜色。换一个风格或关键词试试。'));
    colors.forEach(color => {
      const hex = C.hex(color.hex);
      const button = create('button', 'gradient-colour');
      button.type = 'button';
      button.dataset.gradientColour = hex;
      const estimate = color.estimated ? '（参考图估算）' : '';
      button.setAttribute('aria-label', `使用${label(color)} ${hex}${estimate}`);
      button.title = `${label(color)} · ${hex}${estimate}`;
      button.setAttribute('aria-pressed', String(hex === state.colors[activeStop]));
      const chip = create('span', 'gradient-colour-chip');
      chip.style.backgroundColor = hex;
      chip.setAttribute('aria-hidden', 'true');
      button.append(chip, create('span', 'gradient-colour-name', label(color)), english(`${color.estimated ? '≈ ' : ''}${hex}`, 'gradient-colour-hex'));
      container.append(button);
    });
    document.querySelectorAll('[data-gradient-family]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.gradientFamily === family)));
  }
  function presetCard(preset, dimension = '') {
    const button = create('button', 'gradient-preset');
    button.type = 'button';
    button.dataset.gradientPreset = preset.id;
    button.setAttribute('aria-label', `预览${label(preset, true)}`);
    button.setAttribute('aria-pressed', String(matches(preset)));
    const art = create('span', 'gradient-preset-art');
    art.style.background = C.cssGradient({colors: preset.colors, midpoint: 50}, 90);
    art.setAttribute('aria-hidden', 'true');
    const detail = dimension === 'zodiac' ? '星座色彩灵感'
      : dimension === 'mbti' ? 'MBTI 色彩灵感'
        : dimension === 'elements' ? (preset.elements || []).map(id => ({metal:'金', wood:'木', water:'水', fire:'火', earth:'土'})[id]).join(' + ')
          : label(styleById.get(preset.style)) || '自由搭配';
    button.append(art, create('span', 'gradient-preset-name', label(preset, true)), create('span', 'gradient-preset-meta', `${detail} · ${preset.colors.length} 色渐变`));
    return button;
  }
  function renderPresets() {
    const selectedFamily = $('gradient-preset-family').value;
    const presets = C.sortPresets(data.presets.filter(preset => (presetStyle === 'all' || preset.style === presetStyle)
      && (selectedFamily === 'all' || preset.family === selectedFamily)), data.groups);
    $('gradient-preset-count').textContent = `${presets.length} 套渐变`;
    const container = $('gradient-presets');
    container.replaceChildren();
    let previousFamily;
    presets.forEach(preset => {
      if (preset.family !== previousFamily) container.append(familyHeading(preset.family));
      previousFamily = preset.family;
      container.append(presetCard(preset));
    });
    if (!presets.length) container.append(create('p', 'gradient-empty', '这组筛选暂时没有渐变搭配。换一个色系或风格试试。'));
    document.querySelectorAll('[data-gradient-style]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.gradientStyle === presetStyle)));
  }

  const externalLink = (source, text) => {
    if (!source?.url) return null;
    let url;
    try { url = new URL(source.url); } catch { return null; }
    if (url.protocol !== 'https:' || /tokenfashion/i.test(url.hostname)) return null;
    const anchor = create('a', '', text || source.titleZh || source.title || url.hostname);
    anchor.href = url.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  };
  function renderSources() {
    const container = $('gradient-sources');
    container.replaceChildren();
    const notes = {
      'shutterstock-retro': '选用复古色板中的色号，渐变另行搭配。',
      'colorhunt-pastel': '选用柔和粉彩色号，保留原来的数值。',
      'user-p03': '来自原项目中的用户配色参考。',
      'token-atelier': '原色彩工作室整理的低饱和数字配色。',
      'zhongguose-traditional': '选用公开传统色库中的名称与色号。',
      'qinglu-costume': '参考矿物石绿与石青的配色意象，渐变为重新搭配。',
      'user-colour-cards': '来自原项目收集的参考色卡；≈ 表示参考图估算色。',
      'token-earth': '以奶油、驼色、焦糖、栗棕和可可组成的大地色搭配。'
    };
    data.sources.forEach(source => {
      const item = create('div', 'gradient-source');
      const title = {'token-atelier': '色彩工作室 · 整理配色', 'token-earth': '大地与美拉德配色'}[source.id] || source.titleZh || source.title;
      item.append(externalLink(source, title) || create('span', '', title));
      if (notes[source.id]) item.append(create('p', '', notes[source.id]));
      container.append(item);
    });
  }
  function clearRecommendations() {
    $('gradient-recommendation-cards').replaceChildren();
    $('gradient-recommendation-reason').textContent = '';
    $('gradient-recommendation-source').replaceChildren();
    $('gradient-profile-error').textContent = '';
  }
  function syncDimension() {
    const dimension = $('gradient-dimension').value;
    ['zodiac', 'mbti', 'elements'].forEach(id => { $(`gradient-${id}-field`).hidden = dimension !== id; });
    clearRecommendations();
  }
  function renderProfileOptions() {
    const zodiac = $('gradient-zodiac');
    zodiac.replaceChildren();
    option(zodiac, '', '选择星座');
    Object.entries(data.inspirationRules.zodiac).forEach(([id, sign]) => option(zodiac, id, `${sign.labelZh || sign.label} · ${sign.label}`));
    const mbti = $('gradient-mbti');
    mbti.replaceChildren();
    option(mbti, '', '选择 MBTI');
    Object.keys(C.mbtiDominantFunctions).sort().forEach(type => option(mbti, type, type));
    const elements = $('gradient-elements');
    elements.replaceChildren();
    data.recommendationRules.elements.forEach(element => {
      const item = create('label', 'gradient-element');
      const input = create('input');
      input.type = 'checkbox';
      input.name = 'gradient-element';
      input.value = element.id;
      item.append(input, create('span', '', `${element.labelZh} · ${element.traditionalZh}`));
      elements.append(item);
    });
    syncDimension();
  }
  function recommend(event) {
    event.preventDefault();
    clearRecommendations();
    const dimension = $('gradient-dimension').value;
    const profile = {dimension};
    if (dimension === 'zodiac') profile.zodiac = $('gradient-zodiac').value;
    if (dimension === 'mbti') profile.mbti = $('gradient-mbti').value;
    if (dimension === 'elements') profile.elements = [...$('gradient-elements').querySelectorAll('input:checked')].map(input => input.value);
    const recommendations = C.recommend(data.recommendationPresets, data.colors, profile, data.inspirationRules);
    if (!recommendations.length) {
      $('gradient-profile-error').textContent = dimension === 'zodiac' ? '先选择一个星座，再看看对应的色彩灵感。'
        : dimension === 'mbti' ? '先选择 MBTI 类型，再看看对应的色彩灵感。' : '先选择至少一项五行色彩线索。';
      return;
    }
    const sourceContainer = $('gradient-recommendation-source');
    if (dimension === 'zodiac') {
      const sign = data.inspirationRules.zodiac[profile.zodiac];
      $('gradient-recommendation-reason').textContent = `以${sign.labelZh || sign.label}的象征色为起点，挑出这些可继续编辑的渐变。`;
      const link = externalLink(sign.source, `${sign.source.title} · 象征色参考 ↗`);
      if (link) sourceContainer.append(link);
    } else if (dimension === 'mbti') {
      const functionId = C.mbtiDominantFunctions[profile.mbti];
      const functionNames = {S: '实感 / 绿色', N: '直觉 / 黄色', T: '思考 / 蓝色', F: '情感 / 红色'};
      $('gradient-recommendation-reason').textContent = `${profile.mbti} → ${functionNames[functionId]}。借用主导功能的教学色作配色线索，不代表个人色彩偏好。`;
      const link = externalLink(data.inspirationRules.mbti.source, 'The Myers-Briggs Company · 教学色参考 ↗');
      if (link) sourceContainer.append(link);
    } else {
      const elementNames = {metal:'金', wood:'木', water:'水', fire:'火', earth:'土'};
      $('gradient-recommendation-reason').textContent = `以你选择的${profile.elements.map(id => elementNames[id]).join('、')}为线索，从传统色彩意象中挑选完整渐变。`;
      data.recommendationRules.sources.filter(source => !source.title.startsWith('The Myers-Briggs')).forEach(source => {
        const link = externalLink(source, `${source.title.startsWith('Beijing') ? '北京师范大学 · 传统色彩文化' : '故宫博物院 · 五色文化'} ↗`);
        if (link) sourceContainer.append(link);
      });
    }
    recommendations.forEach(preset => $('gradient-recommendation-cards').append(presetCard(preset, dimension)));
  }

  async function copyText(text, fallback, success, failure) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      status(success);
    } catch {
      fallback.focus();
      fallback.select();
      status(failure);
    }
  }
  async function exportPreview() {
    if (exportBusy) return;
    const exportKind = previewKind;
    const model = models.get(exportKind);
    const value = {colors: [...state.colors], midpoint: state.midpoint};
    const exportAngle = angle;
    const button = $('gradient-export');
    exportBusy = true;
    button.disabled = true;
    try {
      if (model) {
        await ensureModel(exportKind);
        if (!model.full) throw new Error('Preview not ready');
      }
      const output = document.createElement('canvas');
      if (model) paintModel(output, model.full, value);
      else paintCard(output, value, exportAngle);
      const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG unavailable');
      const href = URL.createObjectURL(blob);
      const anchor = create('a');
      anchor.href = href;
      anchor.download = `Haibei-${model?.config.filename || 'Gradient'}-${value.colors.map(color => color.slice(1)).join('-')}.png`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      status(model ? `已生成${model.config.label}预览 PNG。` : '已生成渐变色卡 PNG，可用于自己的设计。');
    } catch {
      status('图片未能导出。配色仍保留在页面中，你可以复制 CSS 或配色链接。');
    } finally {
      exportBusy = false;
      syncSelection();
    }
  }

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const stop = event.target.closest('[data-gradient-stop]');
    if (stop) {
      activeStop = Number(stop.dataset.gradientStop);
      syncSelection();
    }
    const colour = event.target.closest('[data-gradient-colour]');
    if (colour) {
      const colors = [...state.colors];
      colors[activeStop] = colour.dataset.gradientColour;
      update({...state, colors}, colorByHex.get(colour.dataset.gradientColour)?.estimated ? '已应用参考图估算色，也可以继续修改色号。' : '已应用所选颜色。');
    }
    const group = event.target.closest('[data-gradient-family]');
    if (group && groupById.has(group.dataset.gradientFamily)) {
      family = group.dataset.gradientFamily;
      renderLibrary();
    }
    const style = event.target.closest('[data-gradient-style]');
    if (style && (style.dataset.gradientStyle === 'all' || styleById.has(style.dataset.gradientStyle))) {
      presetStyle = style.dataset.gradientStyle;
      renderPresets();
    }
    const presetButton = event.target.closest('[data-gradient-preset]');
    if (presetButton) {
      const preset = presetById.get(presetButton.dataset.gradientPreset);
      if (preset) update({colors: preset.colors, midpoint: 50}, '已应用这套渐变，每个颜色仍可继续调整。');
    }
    const kind = event.target.closest('button[data-preview-kind]');
    if (kind && (kind.dataset.previewKind === 'card' || isObjectView(kind.dataset.previewKind))) {
      previewKind = kind.dataset.previewKind;
      syncSelection();
      syncUrl();
      scheduleDraw();
      const model = models.get(previewKind);
      if (model) {
        status(model.preview ? `${model.config.label}预览固定由上至下，保留原图的明暗纹理。` : `正在准备${model.config.label}预览…`);
        ensureModel(previewKind);
      } else status('当前为独立色卡，可调整方向并导出图片或 CSS。');
    }
  });
  document.querySelectorAll('[name="gradient-count"]').forEach(radio => radio.addEventListener('change', () => {
    const count = Number(radio.value);
    if (!radio.checked || count === state.colors.length) return;
    const middle = `#${C.gradientAt(state, .5).map(channel => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    const colors = count === 2 ? [state.colors[0], state.colors.at(-1)] : [state.colors[0], middle, state.colors.at(-1)];
    update({colors, midpoint: 50});
  }));
  $('gradient-reverse').addEventListener('click', () => update(C.reverse(state), '渐变顺序已反转，中间色位置也已同步。'));
  $('gradient-reset').addEventListener('click', () => {
    activeStop = 0;
    angle = 90;
    update(defaultDesign(), '已恢复藕粉葡萄的初始配色。');
  });
  $('gradient-balance').addEventListener('input', event => update({...state, midpoint: Number(event.target.value)}));
  $('gradient-angle').addEventListener('input', event => {
    const next = Number(event.target.value);
    if (!Number.isFinite(next) || isObjectView(previewKind)) return;
    angle = Math.round(Math.max(0, Math.min(360, next)));
    syncSelection();
    syncUrl();
    scheduleDraw();
  });
  $('gradient-native-colour').addEventListener('input', event => {
    const colors = [...state.colors];
    colors[activeStop] = event.target.value;
    update({...state, colors});
  });
  $('gradient-hex-form').addEventListener('submit', event => {
    event.preventDefault();
    const hex = C.hex($('gradient-hex').value.trim());
    if (!hex) {
      $('gradient-hex-error').textContent = '请输入六位 HEX 色号，例如 #9FAFB3。';
      $('gradient-hex').setAttribute('aria-invalid', 'true');
      return;
    }
    const colors = [...state.colors];
    colors[activeStop] = hex;
    update({...state, colors}, '自定义颜色已应用。');
  });
  $('gradient-library-style').addEventListener('change', renderLibrary);
  $('gradient-colour-search').addEventListener('input', renderLibrary);
  $('gradient-preset-family').addEventListener('change', renderPresets);
  $('gradient-dimension').addEventListener('change', syncDimension);
  $('gradient-profile-form').addEventListener('submit', recommend);
  [$('gradient-zodiac'), $('gradient-mbti'), $('gradient-elements')].forEach(control => control.addEventListener('change', clearRecommendations));
  $('gradient-copy-css').addEventListener('click', () => copyText($('gradient-css').value, $('gradient-css'), '渐变 CSS 已复制。', '无法直接写入剪贴板，已选中下方 CSS，请手动复制。'));
  $('gradient-share').addEventListener('click', () => {
    const field = $('gradient-share-link');
    field.value = shareUrl();
    $('gradient-share-field').hidden = false;
    copyText(field.value, field, '配色链接已复制，链接只包含配色和预览设置。', '无法直接写入剪贴板，已选中配色链接，请手动复制。');
  });
  $('gradient-export').addEventListener('click', exportPreview);
  renderFilters();
  renderProfileOptions();
  renderLibrary();
  renderPresets();
  renderSources();
  syncSelection();
  syncUrl();
  scheduleDraw();
  status(isObjectView(previewKind) ? `正在准备${modelConfigs[previewKind].label}预览…` : '从一套渐变开始，也可以逐个挑选自己的颜色。');
  if (isObjectView(previewKind)) ensureModel(previewKind);
  document.fonts?.ready.then(scheduleDraw);
})();
