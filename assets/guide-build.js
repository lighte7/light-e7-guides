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

  const statLabels = new Map(Object.entries({
    'HP FLAT':'Flat HP', 'ATK FLAT':'Flat ATK', 'DEF FLAT':'Flat DEF',
    SPEED:'Speed', 'EFF RES':'Eff Res', EFF:'Eff', CRIT:'Crit', CDMG:'Crit Dmg'
  }));
  function statLabel(value) {
    return statLabels.get(value.trim().toUpperCase()) || value.trim();
  }

  function gearCards(build) {
    const cards = document.createElement('div');
    cards.className = 'gear-slot-grid';
    let hasDetails = false;
    for (const key of Object.keys(gearSlots)) {
      const card = document.createElement('section');
      card.className = 'gear-slot';
      card.dataset.slot = key;
      card.append(slotHeading(key));

      const fixed = {weapon:'Attack', helmet:'Health', armor:'Defense'}[key];
      if (fixed && !build?.substats?.[key]?.some?.(v => typeof v === 'string' && v.trim())) continue;
      const mainStat = fixed || build?.[key];
      if (typeof mainStat === 'string' && mainStat.trim()) {
        const main = document.createElement('p');
        main.textContent = statLabel(mainStat);
        card.append(main);
        hasDetails = true;
      }

      const values = build?.substats?.[key];
      const substats = Array.isArray(values) ? values.filter(value => typeof value === 'string' && value.trim()) : [];
      if (substats.length) {
        const list = document.createElement('ul');
        for (const substat of substats) {
          const item = document.createElement('li');
          item.textContent = statLabel(substat);
          list.append(item);
        }
        list.setAttribute('aria-label', 'Ideal substats');
        card.append(list);
        hasDetails = true;
      }

      if (card.children.length > 1) cards.append(card);
    }
    return hasDetails ? cards : null;
  }

  const minimumStats = {
    attack: 'Attack',
    defense: 'Defense',
    health: 'Health',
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

  function setGroup(ids) {
    const group = document.createElement('div');
    group.className = 'build-set-group';
    const counts = new Map();
    for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
    for (const [id, count] of counts) {
      const chip = item('sets', id);
      if (!chip) continue;
      if (group.children.length) {
        const plus = document.createElement('span');
        plus.textContent = '+';
        group.append(plus);
      }
      if (count > 1) chip.append(' ×' + count);
      group.append(chip);
    }
    return group;
  }

  function setOptions(build) {
    const groups = Array.isArray(build?.setOptions) ? build.setOptions.filter(Array.isArray) : [];
    const options = document.createElement('div');
    options.className = 'build-set-options';
    for (const ids of groups) {
      const group = setGroup(ids);
      if (!group.children.length) continue;
      if (options.children.length) {
        const divider = document.createElement('span');
        divider.className = 'build-set-or';
        divider.textContent = 'OR';
        options.append(divider);
      }
      options.append(group);
    }
    return options.children.length ? options : null;
  }

  const tipLabels = {buildArtifactNotes: 'Build and Artifact Notes', whenToPick: 'When to Pick', goodAgainst: 'Good Against', weakAgainst: 'Weak Against'};
  function render(build, hero) {
    const section = document.createElement('section');
    section.className = 'guide-build';
    const heading = document.createElement('h2');
    heading.textContent = 'Recommended build';
    const list = document.createElement('div');
    list.className = 'build-layout';
    const overview = document.createElement('div');
    overview.className = 'build-overview';
    section.append(heading, list);

    function add(label, value) {
      const group = document.createElement('dl');
      const term = document.createElement('dt');
      term.textContent = label;
      const details = document.createElement('dd');
      details.append(...value);
      group.append(term, details);
      if (label === 'Priority stats') group.className = 'build-priority';
      if (label === 'Equipment' || label === 'Example build') {
        group.className = label === 'Equipment' ? 'build-equipment' : 'build-sample';
        list.append(group);
      } else {
        if (!overview.parentNode) list.prepend(overview);
        if (label === 'Recommended Sets and Stats') overview.prepend(group);
        else overview.append(group);
      }
    }

    const options = setOptions(build);
    if (options) {
      add('Gear sets', [options]);
    } else {
      const sets = Array.isArray(build?.sets) ? build.sets.map(id => item('sets', id)).filter(Boolean) : [];
      if (sets.length) add('Gear sets', sets);
    }
    const artifacts = Array.isArray(build?.artifacts) ? build.artifacts.map(id => item('artifacts', id)).filter(Boolean) : [];
    if (artifacts.length) add('Artifacts', artifacts);

    const priority = build?.priorityStats;
    if (typeof priority === 'string' && priority.trim()) add('Priority stats', [priority.split(/[>›]/).map(statLabel).join('  ›  ')]);
    const gear = gearCards(build);
    if (gear) add('Equipment', [gear]);

    function statList(stats) {
      const targets = document.createElement('ul');
      targets.className = 'build-targets';
      for (const [key, label] of Object.entries(minimumStats)) {
        const value = stats?.[key];
        if (!Number.isSafeInteger(value) || value < 0) continue;
        const target = document.createElement('li');
        target.className = 'build-item';
        const number = value.toLocaleString('en-US');
        const amount = document.createElement('strong');
        amount.textContent = number + (percentStats.has(key) ? '%' : '') + '+';
        target.append(label, amount);
        targets.append(target);
      }
      return targets;
    }
    if (Array.isArray(build?.optionStats) && Array.isArray(build.setOptions)) {
      const columns = document.createElement('div');
      columns.className = 'build-stat-columns';
      build.setOptions.forEach((ids, index) => {
        if (!Array.isArray(ids) || !ids.length) return;
        const targets = statList(build.optionStats[index]);
        if (!targets.children.length) return;
        const column = document.createElement('div');
        column.append(setGroup(ids), targets);
        columns.append(column);
      });
      if (columns.children.length) {
        add('Recommended Sets and Stats', [columns]);
        const count = build.setOptions.filter(ids => Array.isArray(ids) && ids.length).length;
        if (options && columns.children.length === count) options.closest('dl').remove();
      }
    } else {
      const targets = statList(build?.minimumStats);
      if (targets.children.length) {
        const setsPanel = options?.closest('dl');
        if (setsPanel) setsPanel.remove();
        targets.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));column-gap:24px';
        add(options ? 'Recommended Sets and Stats' : 'Recommended Stats', options ? [options, targets] : [targets]);
      }
    }

    if (gear && hero?.name && /^[a-z0-9_-]+$/i.test(hero.id)) {
      const center = document.createElement('div');
      center.className = 'gear-hero';
      const portrait = document.createElement('img');
      portrait.alt = '';
      portrait.width = portrait.height = 112;
      const fallback = new URL('portraits/' + hero.id + '.webp', base).href;
      const gameId = hero.id === 'azure-blood-dancer-ravi' ? 'c5019' : hero.gameId;
      const alternate = ['c6023','c5069','c5190','c2187','c7016','c1183','c5147','c2186','c1191','c6024','c1189','c2181','c2188','c1193','c2185','c1180','c2184','c2076','c2148','c5112'];
      const artId = alternate.includes(gameId) ? gameId + '_1' : gameId;
      portrait.onerror = () => {
        if (portrait.src === fallback) return portrait.remove();
        portrait.classList.remove('gear-art');
        portrait.src = fallback;
      };
      if (/^c\d+(_1)?$/.test(artId) && artId !== 'c5004') {
        portrait.className = 'gear-art';
        portrait.referrerPolicy = 'no-referrer';
        portrait.src = 'https://e7codex.com/assets/' + artId + '/pose.webp';
      } else portrait.src = fallback;
      const heading = document.createElement('h3');
      heading.textContent = 'Ideal Gear and Substats';
      heading.style.cssText = 'margin:0;text-align:center;text-wrap:balance;color:#e9bd77;font-size:1rem;line-height:1.3';
      center.append(heading, portrait);
      if (!overview.children.length) overview.remove();
      gear.prepend(center);
    }

    const image = exampleImage(build?.exampleImage);
    if (image) add('Example build', [image]);
    function notesSection(title) {
      const block = document.createElement('section');
      block.className = 'guide-notes';
      const heading = document.createElement('h2');
      heading.textContent = title;
      block.append(heading);
      section.append(block);
      return block;
    }
    const notes = build?.gameplayTips?.buildArtifactNotes;
    if (typeof notes === 'string' && notes.trim()) {
      const body = document.createElement('p');
      body.textContent = notes.trim();
      notesSection(tipLabels.buildArtifactNotes).append(body);
    }
    const tips = document.createElement('div');
    tips.className = 'gameplay-tips';
    for (const [key, title] of Object.entries(tipLabels)) {
      if (key === 'buildArtifactNotes') continue;
      const value = build?.gameplayTips?.[key];
      if (typeof value !== 'string' || !value.trim()) continue;
      const card = document.createElement('div');
      const label = document.createElement('h3');
      const body = document.createElement('p');
      label.textContent = title;
      body.textContent = value.trim();
      card.append(label, body);
      tips.append(card);
    }
    if (tips.children.length) notesSection('Gameplay Notes').append(tips);
    if (!list.children.length) {
      heading.remove();
      list.remove();
    }
    return section.children.length ? section : null;
  }

  function banner(post, hero, tiers) {
    if (!hero || post.category !== 'Hero guide') return null;
    const panel = document.createElement('header');
    panel.className = 'hero-banner';
    const portrait = document.createElement('img');
    portrait.alt = '';
    portrait.src = new URL('portraits/' + encodeURIComponent(hero.id) + '.webp', base).href;
    portrait.onerror = () => portrait.remove();
    const copy = document.createElement('div');
    panel.append(portrait, copy);
    function line(tag, text, parent = copy) {
      const el = document.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    }
    const meta = line('div', [hero.element, hero.class].filter(Boolean).join('  ·  '));
    meta.className = 'hero-meta';
    if (hero.rarity) line('span', '★'.repeat(hero.rarity), meta);
    line('h1', hero.name);
    const badges = document.createElement('div');
    badges.className = 'hero-badges';
    const rank = tiers?.rows?.find(row => row.ids.includes(hero.id));
    if (rank) line('span', rank.tier === 'TIER 0' ? 'Tier 0' : rank.tier ? rank.tier + ' Tier' : rank.label, badges);
    if (tiers?.standardBuilds?.includes(hero.id)) line('span', '★ Recommended for Standard RTA', badges).className = 'recommended';
    if (badges.children.length) copy.append(badges);
    const title = post.title?.trim();
    const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (title && !normalize(hero.name).endsWith(normalize(title))) line('strong', title);
    if (post.summary?.trim()) line('p', post.summary);
    line('small', 'Written by Light');
    return panel;
  }

  return {banner, item, render, tipLabels, minimumStats, percentStats, exampleImage, gearSlots, mainStatSlots, slotHeading};
})();
