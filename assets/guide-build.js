const guideBuild = (() => {
  const base = new URL('.', document.currentScript.src);
  const slots = {
    priorityStats: 'Priority stats',
    necklace: 'Necklace main stat',
    ring: 'Ring main stat',
    boots: 'Boots main stat'
  };

  function item(kind, id) {
    const entry = Object.hasOwn(buildCatalog[kind], id) ? buildCatalog[kind][id] : null;
    if (!entry) return null;

    const chip = document.createElement('span');
    chip.className = 'build-item';
    if (Number.isInteger(entry.position)) {
      const icon = document.createElement('span');
      icon.className = 'build-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.style.backgroundImage = `url("${new URL(kind + '-icons.webp', base)}")`;
      const x = entry.position % 16 * 40;
      const y = Math.floor(entry.position / 16) * 40;
      icon.style.backgroundPosition = `-${x}px -${y}px`;
      chip.append(icon);
    }
    chip.append(entry.name);
    return chip;
  }

  function render(build) {
    const section = document.createElement('section');
    section.className = 'guide-build';
    const heading = document.createElement('h2');
    heading.textContent = 'Recommended build';
    const list = document.createElement('dl');
    section.append(heading, list);

    function add(label, value) {
      const term = document.createElement('dt');
      term.textContent = label;
      const details = document.createElement('dd');
      details.append(...value);
      list.append(term, details);
    }

    for (const [kind, label] of Object.entries({sets: 'Recommended sets', artifacts: 'Recommended artifacts'})) {
      const choices = Array.isArray(build?.[kind]) ? build[kind].map(id => item(kind, id)).filter(Boolean) : [];
      if (choices.length) add(label, choices);
    }

    for (const [key, label] of Object.entries(slots)) {
      const value = build?.[key];
      if (typeof value === 'string' && value.trim()) add(label, [value]);
    }
    return list.children.length ? section : null;
  }

  return {item, render};
})();
