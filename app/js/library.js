/** The catalog is the only source of library navigation, including legacy Space. */
export function buildLibrary(catalog, content) {
  const entries = new Map(catalog.experiences.map(entry => [entry.id, entry]));
  const categories = new Map(catalog.categories.map(category => [category.id, category]));
  const active = catalog.experiences.filter(entry => !entry.archived);
  const choice = entry => ({ ...entry, scene: entry.id,
    categoryTitle: categories.get(entry.category || entry.id)?.title });
  const worlds = {};
  for (const collection of catalog.collections) {
    worlds[collection.id] = { ...collection, parent: collection.category,
      choices: active.filter(entry => entry.collection === collection.id).map(choice) };
  }
  for (const category of catalog.categories) {
    worlds[category.id] = { ...category, parent: 'home',
      choices: [
        ...catalog.collections.filter(group => group.category === category.id && worlds[group.id].choices.length).map(choice),
        ...active.filter(entry => entry.category === category.id && !entry.collection).map(choice),
      ] };
  }
  worlds.home = { ...catalog.home,
    choices: catalog.categories.filter(category => worlds[category.id].choices.length).map(choice) };
  for (const entry of catalog.experiences) {
    if (content.scenes[entry.id]) content.scenes[entry.id].world = entry.collection || entry.category;
  }
  content.worlds = worlds;
  const recent = active.map((entry, index) => ({entry, index}))
    .sort((a, b) => b.entry.published.localeCompare(a.entry.published) || b.index - a.index).map(item => item.entry);
  const newest = recent[0];
  return { catalog, entries, active, recent, newest, content };
}

export async function loadLibrary() {
  const read = async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Content unavailable: ${path}`);
    return response.json();
  };
  const [catalog, content] = await Promise.all([read('catalog.json'), read('content.json')]);
  await Promise.all(catalog.experiences.filter(entry => entry.kind === 'module').map(async entry => {
    const lesson = await read(entry.content);
    entry.lesson = lesson;
    content.scenes[entry.id] = {title: entry.title, world: entry.collection || entry.category, clips: lesson.clips};
    content.narration.push(...lesson.narration);
  }));
  return buildLibrary(catalog, content);
}

/** The whole card is a touch target; its label and action remain live HTML. */
export function createCard(choice, resume = false) {
  const button = document.createElement('button');
  button.className = `adventure portal ${choice.color || 'peach'}`;
  button.dataset.scene = choice.scene || choice.id;
  button.dataset.category = choice.category || choice.id;
  button.setAttribute('aria-label', `${resume ? 'Resume ' : ''}${choice.question || choice.title}`);
  if (resume) button.classList.add('resume-adventure');
  const picture = document.createElement('div');
  picture.className = 'celestial portal-picture';
  const cover = choice.cover || (choice.art.includes('/') ? choice.art : null);
  if (cover) {
    const img = document.createElement('img'); img.src = cover; img.alt = ''; img.draggable = false; img.decoding = 'async';
    picture.append(img);
  } else {
    picture.classList.add('symbol-picture');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', `#${choice.art}`); svg.setAttribute('aria-hidden', 'true'); svg.append(use); picture.append(svg);
  }
  const label = document.createElement('span'); label.className = 'portal-label';
  const name = document.createElement('span'); name.className = 'choice-name'; name.textContent = choice.question || choice.title;
  const play = document.createElement('span'); play.className = 'choice-arrow'; play.setAttribute('aria-hidden', 'true');
  if (choice.question) {
    const triangle = document.createElement('span'); triangle.className = 'play-icon'; play.append(triangle);
  } else {
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(arrow.namespaceURI, 'use'); use.setAttribute('href', '#next'); arrow.append(use); play.append(arrow);
  }
  const action = document.createElement('span'); action.textContent = choice.question ? 'Explore' : `Explore ${choice.title}`;
  play.append(action);
  label.append(name, play);
  button.append(picture, label);
  return button;
}
