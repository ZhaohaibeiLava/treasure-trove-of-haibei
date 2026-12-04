/* Adapted from TOKEN Colour Studio: pure colour and recommendation rules. */
(() => {
  'use strict';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const hex = value => /^#?[0-9a-f]{6}$/i.test(String(value)) ? `#${String(value).replace(/^#/, '').toUpperCase()}` : null;
  const rgb = value => {
    const normalized = hex(value);
    return normalized ? [1, 3, 5].map(i => parseInt(normalized.slice(i, i + 2), 16)) : null;
  };
  // Perceived lightness uses linear sRGB, so yellow and blue sort by how light
  // they look rather than by the magnitude of their HEX codes.
  const luminance = value => {
    const channels = rgb(value);
    if (!channels) return 0;
    const linear = channels.map(channel => {
      const s = channel / 255;
      return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
    });
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  };
  function sortColors(colors, groups = ['green', 'purple', 'blue', 'pink', 'earth', 'warm', 'neutral']) {
    const order = new Map(groups.map((group, index) => [typeof group === 'string' ? group : group.id, index]));
    return [...colors].sort((a, b) => (order.get(a.family) ?? order.size) - (order.get(b.family) ?? order.size)
      || luminance(b.hex) - luminance(a.hex)
      || String(a.hex).localeCompare(String(b.hex))
      || String(a.id).localeCompare(String(b.id)));
  }
  function design(value) {
    if (!Array.isArray(value?.colors) || ![2, 3].includes(value.colors.length)) return null;
    const colors = value.colors.map(hex);
    if (colors.some(color => !color)) return null;
    const midpoint = Number(value.midpoint);
    return { colors, midpoint: Number.isFinite(midpoint) ? Math.round(clamp(midpoint, 25, 75)) : 50 };
  }
  // Explicit sRGB interpolation matches gradientAt() and exported raster colours.
  function cssGradient(value, angle = 90) {
    const normalized = design(value);
    if (!normalized) return null;
    const numericAngle = Number(angle);
    const degrees = Number.isFinite(numericAngle) ? numericAngle : 90;
    const stops = normalized.colors.map((color, index) => {
      const position = index === 0 ? 0 : index === normalized.colors.length - 1 ? 100 : normalized.midpoint;
      return `${color} ${position}%`;
    });
    return `linear-gradient(${degrees}deg in srgb, ${stops.join(', ')})`;
  }
  function mix(stops, t, midpoint = 50) {
    const position = clamp(t, 0, 1);
    const middle = midpoint / 100;
    const segment = stops.length === 3 && position > middle ? 1 : 0;
    const start = segment ? middle : 0;
    const end = stops.length === 3 && !segment ? middle : 1;
    const fraction = clamp((position - start) / (end - start), 0, 1);
    return stops[segment].map((channel, i) => channel + (stops[segment + 1][i] - channel) * fraction);
  }
  const gradientAt = (value, t) => mix(value.colors.map(rgb), t, value.midpoint).map(Math.round);
  // Judge a complete gradient, including its middle, rather than just its
  // often-ivory neckline. Keep the neckline-to-hem colour sequence intact.
  function paletteLuminance(preset) {
    const value = design({ colors: preset.colors, midpoint: 50 });
    if (!value) return 0;
    let total = 0;
    for (let index = 0; index <= 32; index += 1) {
      const sample = gradientAt(value, index / 32);
      total += luminance(`#${sample.map(channel => channel.toString(16).padStart(2, '0')).join('')}`);
    }
    return total / 33;
  }
  function sortPresets(presets, groups = ['green', 'purple', 'blue', 'pink', 'earth', 'warm', 'neutral']) {
    const order = new Map(groups.map((group, index) => [typeof group === 'string' ? group : group.id, index]));
    const lightness = new Map(presets.map(preset => [preset, paletteLuminance(preset)]));
    return [...presets].sort((a, b) => (order.get(a.family) ?? order.size) - (order.get(b.family) ?? order.size)
      || lightness.get(b) - lightness.get(a)
      || String(a.id).localeCompare(String(b.id)));
  }
  const reverse = value => ({ colors: [...value.colors].reverse(), midpoint: value.colors.length === 3 ? 100 - value.midpoint : value.midpoint });
  function paint(base, mask, width, height, value, yRange) {
    const output = new Uint8ClampedArray(base);
    const stops = value.colors.map(rgb);
    const span = Math.max(1, yRange[1] - yRange[0]);
    for (let y = 0; y < height; y += 1) {
      const target = mix(stops, (y - yRange[0]) / span, value.midpoint);
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        const alpha = mask[i + 3] / 255;
        if (!alpha) continue;
        const light = base[i] * .2126 + base[i + 1] * .7152 + base[i + 2] * .0722;
        const shade = clamp(light / 205, .25, 1.25);
        const highlight = Math.max(0, light - 218) * .38;
        for (let c = 0; c < 3; c += 1) output[i + c] = base[i + c] * (1 - alpha) + clamp(target[c] * shade + highlight, 0, 255) * alpha;
      }
    }
    return output;
  }
  // Traditional five-colour associations; garment shades are individually curated.
  const elementColours = { wood: 'Qing / green', fire: 'Red', earth: 'Yellow', metal: 'White', water: 'Xuan / black' };
  // Official MBTI teaching colours refer to the dominant function, not clothing preference.
  const mbtiDominantFunctions = { ISTJ: 'S', ISFJ: 'S', ESTP: 'S', ESFP: 'S', INFJ: 'N', INTJ: 'N', ENFP: 'N', ENTP: 'N', ISTP: 'T', INTP: 'T', ESTJ: 'T', ENTJ: 'T', ISFP: 'F', INFP: 'F', ESFJ: 'F', ENFJ: 'F' };
  function recommend(presets, colors, profile = {}, inspirationRules = {}) {
    if (!['zodiac', 'mbti', 'elements'].includes(profile.dimension)) return [];
    const knownColors = new Set(colors.map(color => hex(color.hex)));
    const approved = presets.filter(preset => preset.recommendationApproved === true && Array.isArray(preset.elements) && preset.elements.every(element => Object.hasOwn(elementColours, element)) && Array.isArray(preset.colors) && [2, 3].includes(preset.colors.length) && preset.colors.every(color => knownColors.has(hex(color))));
    const byId = new Map(approved.map(preset => [preset.id, preset]));
    const selected = ids => Array.isArray(ids) ? [...new Set(ids)].map(id => byId.get(id)).filter(Boolean).slice(0, 3) : [];
    if (profile.dimension === 'zodiac') {
      const signs = inspirationRules.zodiac || {};
      return Object.hasOwn(signs, profile.zodiac) ? selected(signs[profile.zodiac].paletteIds) : [];
    }
    if (profile.dimension === 'mbti') {
      const group = Object.hasOwn(mbtiDominantFunctions, profile.mbti) ? mbtiDominantFunctions[profile.mbti] : '';
      return selected(inspirationRules.mbti?.groups?.[group]?.paletteIds);
    }
    const elements = [...new Set(Array.isArray(profile.elements) ? profile.elements : [])].filter(element => Object.hasOwn(elementColours, element));
    if (!elements.length) return [];
    // Choose complete approved designs. Never assemble endpoints from profile labels.
    const candidates = approved.filter(preset => preset.elements.some(element => elements.includes(element)));
    const ranked = candidates.map((preset, index) => {
      const matched = preset.elements.filter(element => elements.includes(element)).length;
      const outside = preset.elements.filter(element => !elements.includes(element)).length;
      return { preset, matched, outside, series: [...preset.elements].sort().join('-'), index };
    });
    const result = [];
    const usedSeries = new Map();
    while (ranked.length && result.length < 3) {
      ranked.sort((a, b) => b.matched - a.matched || a.outside - b.outside || (elements.length === 1 ? 0 : (usedSeries.get(a.series) || 0) - (usedSeries.get(b.series) || 0)) || a.index - b.index);
      const chosen = ranked.shift();
      result.push(chosen.preset);
      usedSeries.set(chosen.series, (usedSeries.get(chosen.series) || 0) + 1);
    }
    return result;
  }
  window.HaibeiGradientCore = { hex, rgb, luminance, sortColors, paletteLuminance, sortPresets, design, cssGradient, gradientAt, reverse, paint, recommend, elementColours, mbtiDominantFunctions };
})();
