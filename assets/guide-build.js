const guideBuild = (() => {
  const base = new URL('.', document.currentScript.src);
  const gearSlots = {
    weapon: 'Weapon',
    helmet: 'Helmet',
    armor: 'Armor',
    necklace: 'Necklace',
    ring: 'Ring',
    boots: 'Boots'
  };
  const mainStatSlots = new Set(['necklace', 'ring', 'boots']);

  function slotHeading(key, tag = 'h4') {
    const heading = document.createElement(tag);
    heading.className = 'gear-slot-heading';
    const index = Object.keys(gearSlots).indexOf(key);
    const icon = document.createElement('span');
    icon.className = 'gear-slot-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.style.backgroundImage = `url("${new URL('gear-slot-icons.webp', base)}")`;
    icon.style.backgroundPosition = `-${index * 32}px 0`;
    heading.append(icon, gearSlots[key]);
    return heading;
  }

  function gearCards(build) {
    const cards = document.createElement('div');
    cards.className = 'gear-slot-grid';
    let hasDetails = false;
    for (const key of Object.keys(gearSlots)) {
      const card = document.createElement('section');
      card.className = 'gear-slot';
      card.append(slotHeading(key));

      const mainStat = mainStatSlots.has(key) ? build?.[key] : null;
      if (typeof mainStat === 'string' && mainStat.trim()) {
        const main = document.createElement('p');
        main.textContent = 'Main stat: ' + mainStat;
        card.append(main);
        hasDetails = true;
      }

      const values = build?.substats?.[key];
      const substats = Array.isArray(values) ? values.filter(value => typeof value === 'string' && value.trim()) : [];
      if (substats.length) {
        const label = document.createElement('p');
        label.textContent = 'Ideal substats';
        const list = document.createElement('ul');
        for (const substat of substats) {
          const item = document.createElement('li');
          item.textContent = substat;
          list.append(item);
        }
        card.append(label, list);
        hasDetails = true;
      }

      cards.append(card);
    }
    return hasDetails ? cards : null;
  }

  const minimumStats = {
    attack: 'Attack',
    health: 'HP',
    defense: 'Defense',
    speed: 'Speed',
    criticalChance: 'Critical Hit Chance',
    criticalDamage: 'Critical Hit Damage',
    effectiveness: 'Effectiveness',
    resistance: 'Effect Resistance'
  };
  const percentStats = new Set(['criticalChance', 'criticalDamage', 'effectiveness', 'resistance']);

  function exampleImage(source) {
    if (typeof source !== 'string' || source.length > 230000 ||
        !/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(source)) return null;
    const image = document.createElement('img');
    image.className = 'build-example';
    image.alt = 'Example build showing in-game gear and stats';
    image.src = source;
    image.loading = 'lazy';
    image.decoding = 'async';
    return image;
  }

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

    const priority = build?.priorityStats;
    if (typeof priority === 'string' && priority.trim()) add('Priority stats', [priority]);
    const gear = gearCards(build);
    if (gear) add('Gear slots', [gear]);

    const targets = document.createElement('ul');
    targets.className = 'build-targets';
    for (const [key, label] of Object.entries(minimumStats)) {
      const value = build?.minimumStats?.[key];
      if (!Number.isSafeInteger(value) || value < 0) continue;
      const target = document.createElement('li');
      target.className = 'build-item';
      const number = value.toLocaleString('en-US');
      target.textContent = label + ' ' + number + (percentStats.has(key) ? '%' : '') + '+';
      targets.append(target);
    }
    if (targets.children.length) add('Recommended minimum stats', [targets]);

    const image = exampleImage(build?.exampleImage);
    if (image) add('Example build', [image]);
    return list.children.length ? section : null;
  }

  return {item, render, minimumStats, percentStats, exampleImage, gearSlots, mainStatSlots, slotHeading};
})();
