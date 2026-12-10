const guideBody = (() => {
  const imageLine = /^!\[([^\]\r\n]*)\]\(image:([a-z0-9-]+)\)$/;
  const lines = value => String(value || '').split(/\r?\n/);
  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]
  );
  const inline = value => escape(value)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  function referencedImages(value, images) {
    const references = new Set();
    for (const line of lines(value)) {
      const match = line.trim().match(imageLine);
      if (match) references.add(match[2]);
    }
    return Object.fromEntries(Object.entries(images || {}).filter(([id]) => references.has(id)));
  }

  function render(value, images) {
    let output = '';
    let inList = false;
    for (const line of lines(value)) {
      const item = line.match(/^[-*] (.+)$/);
      if (item) {
        if (!inList) output += '<ul>';
        inList = true;
        output += '<li>' + inline(item[1]) + '</li>';
        continue;
      }
      if (inList) output += '</ul>';
      inList = false;

      const imageReference = line.trim().match(imageLine);
      if (imageReference) {
        const [, description, id] = imageReference;
        const image = guideBuild.exampleImage(images?.[id]);
        if (image) {
          image.className = 'guide-inline-image';
          image.alt = description;
          output += '<figure class="guide-inline-figure">' + image.outerHTML + '</figure>';
          continue;
        }
      }

      const heading = line.match(/^(#{1,3}) +(.+)$/);
      if (heading) {
        const level = heading[1].length;
        output += '<h' + level + '>' + inline(heading[2]) + '</h' + level + '>';
      } else if (line.trim()) {
        output += '<p>' + inline(line) + '</p>';
      }
    }
    return output + (inList ? '</ul>' : '');
  }

  return {referencedImages, render};
})();
