'use strict';

// Fora.Deck content blocks in logical pixels, without system title bars.
const deckPreview = (() => {
  // Match Qt's source text and Russian catalog. Only local interface strings are used here.
  const t = source => document.documentElement.lang === 'ru' && typeof russianTranslations !== 'undefined'
    ? russianTranslations['deck.' + source] ?? source : source;
  const markUrl = new URL('fora_deck_mark.svg', document.currentScript.src);
  const logo = '<img src="' + markUrl.href + '" alt="" draggable="false">';
  const icon = (name, size = 18) => name
    ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${deckIcons[name]}</svg>` : '';
  const box = (x, y, w, h, style, content = '') =>
    `<span class="${style}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${content}</span>`;
  const text = (x, y, value, style = '') => box(x, y, 1, 0, 'label ' + style, value);
  const paragraph = (x, y, width, value, style) => box(x, y - 8, width, 0, 'paragraph ' + style, value);
  const mark = (x, y, name, size = 18, style = '') => box(x, y, size, size, 'symbol ' + style, icon(name, size));
  const button = (x, y, w, label, name, style = '', h = 34) =>
    box(x, y, w, h, 'control ' + style, icon(name) + label);
  const field = (x, y, w, label, style = '') => box(x, y, w, 36, 'field ' + style, label);
  const select = (x, y, w, label) => field(x, y, w, label + icon('ChevronDown', 15), 'select');
  const scroll = (x, y, h) => box(x, y, 6, h, 'scrollbar');
  const line = (x, y, w) => box(x, y, w, 1, 'line');
  const repeat = (items, render) => items.map(render).join('');
  const appIcon = (x, y, app, w = 42) => app === 'API Console'
    ? mark(x, y - 4, 'PanelTop', w)
    : box(x, y, w, w * .74, 'executable', icon('Settings', w * .42) + icon('Settings', w * .31));

  const navigation = () => [
    ['LayoutGrid', t('Library')], ['Star', t('Favorites')], ['Copy', t('Running applications')],
    ['ListOrdered', t('Scenarios')], ['PanelsLeftBottom', t('Workspaces')], ['File', t('My files')]
  ];
  function navItem(x, y, w, name, label, active) {
    return box(x, y, w, 38, 'nav-row' + (active ? ' active' : ''), icon(name) + label);
  }
  function shell(active, inspector = false) {
    return box(29, 29, 32, 32, 'brand-mark', logo) +
      text(71, 43, 'Fora<span class="accent">.</span>Deck', 'brand-title') +
      repeat(navigation(), ([name, label], i) => navItem(30, 85 + 48 * i + (i > 2 ? 12 : 0), 234, name, label, i === active)) +
      text(29, 422, t('My tags'), 'muted') + mark(234, 413, 'Plus') +
      field(29, 448, 236, t('Search tags'), 'dim') +
      repeat(['Create', 'Develop', 'Plan', 'Utilities'], (tag, i) =>
        text(43, 510 + 36 * i, '#' + t(tag)) + text(242, 510 + 36 * i, [4, 4, 5, 3][i], 'dim')) +
      navItem(30, 687, 234, 'Settings', t('Settings')) +
      navItem(30, 731, 234, 'CircleHelp', t('Take a quick tour')) +
      box(296, 8, inspector ? 564 : 969, 776, 'panel') + (inspector ? box(879, 8, 386, 776, 'inspector') : '');
  }

  function search(end, filtered = false) {
    const w = end - 495;
    return box(312, 24, w, 44, 'field search' + (filtered ? ' focused' : ' dim'),
      icon('Search', 15) + (filtered ? '<span class="query-value"></span>' + icon('CircleX', 15) : t('Search, calculate or enter a path') + '<span>Ctrl+K</span>')) +
      button(end - 169, 29, 113, t('Add'), 'Plus') + button(end - 42, 29, 42, '', 'PanelTop') + mark(end - 21, 45, 'Search', 12, 'search-action');
  }

  const applications = ['API Console', 'Archive Manager', 'Atlas Browser', 'Canvas Studio', 'Draft Notes',
    'Focus Timer', 'Folder Navigator', 'Layout Preview', 'Markdown Desk', 'Palette Lab'];
  function favorite(x, y, i, size) {
    return mark(x, y, 'Star', size, favorites.has(i) ? 'favorite' : 'dim');
  }
  function card(app, i) {
    const tag = t(tags[applications.indexOf(app)]);
    return box(316 + i % 2 * 240, 196 + Math.floor(i / 2) * 184, 232, 176, 'card' + (!i ? ' selected' : ''),
      appIcon(12, 17, app) + favorite(172, 12, applications.indexOf(app), 22) + mark(196, 13, 'Ellipsis', 22, 'ink') +
      text(12, 75, app) + box(12, 113, 96, 24, 'tag', '#' + tag) + text(12, 155, appStatus(app), 'dim'));
  }
  function list(matches) {
    return text(324, 211, t('Application'), 'muted') + text(657, 211, t('Status'), 'muted') +
      mark(625, 204, 'ChevronUp', 13) + line(312, 229, 519) +
      box(312, 230, 519, 495, 'clip', repeat(matches, (id, i) => {
        const app = applications[id];
        const y = 26 + 52 * i;
        return favorite(13, y - 7, id, 14) + appIcon(44, y - 12, app, 32) + text(87, y, app) +
          box(345, y - 4, 8, 8, 'dot') + text(360, y, appStatus(app), 'dim small');
      }));
  }
  function details(app) {
    const offset = app === 'API Console' ? 0 : 18;
    return button(1148, 29, 42, '', 'Star', favorites.has(applications.indexOf(app)) ? 'favorite' : '') + button(1202, 29, 42, '', 'Ellipsis') +
      appIcon(900, 79 + offset / 3, app, 54 - offset / 3) + text(967, 87, app, 'brand-title') +
      text(967, 117, appStatus(app), 'muted') + button(900, 141, 344, t(running && app === 'API Console' ? 'Stop' : 'Launch'), running && app === 'API Console' ? 'Square' : 'Play', 'primary-action', 42) +
      text(900, 220, t('Tags'), 'muted') + button(1130, 203, 112, t('Edit'), 'Pencil', 'plain') +
      text(900, 257, '#' + t(tags[applications.indexOf(app)])) + text(900, 293, t('Application path'), 'muted') +
      text(900, 320, t('Path hidden'), 'muted') + button(900, 395 + offset, 171, t('Copy path'), 'Copy') +
      button(1081, 395 + offset, 149, t('Open folder'), 'Folder') +
      button(900, 537 + offset / 2, 344, t('Edit'), 'Pencil') + line(900, 594 + offset / 2, 344) +
      button(900, 606 + offset / 2, 207, t('Remove from library'), 'Trash2', 'plain danger');
  }
  function library(view) {
    const rows = libraryModes.get(view);
    const matches = matchingApps(view);
    const app = applications[matches[0]];
    const filtered = Boolean(searches.get(view));
    return shell(0, true) + search(843, filtered) + text(312, 107, t('Library'), 'heading') +
      text(462, 106, matches.length, 'muted') +
      select(filtered ? 476 : 618, 88, 226, icon('ListFilter', 16) + t('By name')) +
      select(filtered ? 710 : 312, filtered ? 88 : 132, 134, rows ? t('List') : t('Cards')) +
      button(filtered ? 312 : 455, 133, 185, t('Library actions') + icon('ChevronDown', 12)) +
      (filtered ? '' : scroll(835, 198, rows ? 149 : 187)) +
      (!app ? text(329, 226, t('No results'), 'muted') : rows ? list(matches) + mark(1062, 375, 'PanelTop', 21) + text(994, 413, t('Select an application'), 'muted')
        : repeat(matches.slice(0, 6), (id, i) => card(applications[id], i)) + details(app)) +
      text(312, filtered ? 744 : 754, t('↑↓  Select     Enter  Launch') + (filtered ? '     Ctrl+K' : ''), 'muted small') +
      (filtered ? text(312, 758, t('Search'), 'muted small') : '') +
      button(rows ? 730 : 576, 737, 114, t('Details'), 'PanelTop', 'plain') +
      (rows ? '' : button(700, 737, 143, t('Clear selection')));
  }


  const resources = () => ['Codefin', t('Project folder'), 'Pixraft'];
  function resourceRows(x, y, width, column, editing) {
    return text(x + 12, y - 19, t('Resource'), 'muted') + text(x + column, y - 19, editing ? t('Type') : t('Status'), 'muted') +
      line(x, y - 1, width) + repeat(editing ? orderedResources(order) : workspaceItems()[workspaceIndex], (app, i) => {
        const left = editing ? 31 : 11;
        return box(x, y + 40 * i, width, 40, i === 1 ? 'stripe' : editing && !i ? 'highlight' : '',
          (editing ? box(11, 13, 14, 14, 'check', icon('Check', 12)) : '') +
          (app === t('API documentation') ? mark(left, 9, 'ExternalLink', 21) : appIcon(left, 12, app, 22)) +
          text(left + 28, 20, app) + text(column, 20, app === t('API documentation') ? t('Link') : t('Application')));
      });
  }
  function workspaces() {
    return shell(4) + text(312, 60, t('Workspaces'), 'heading') +
      text(312, 94, t('Open a group of applications, files, folders and links together.'), 'muted') +
      button(313, 112, 192, t('New workspace'), 'Plus', 'primary-action', 42) +
      button(517, 116, 212, t('Capture open windows'), 'Copy') +
      text(324, 185, t('Name'), 'muted') + text(1159, 185, t('Resources'), 'muted') + line(312, 202, 925) +
      scroll(1240, 205, 68) +
      repeat(workspaceNames(), (label, i) =>
        box(312, 203 + 40 * i, 925, 40, i === workspaceIndex ? 'highlight' : '',
          (i === workspaceIndex ? box(0, 0, 835, 40, 'focused') : '') + mark(12, 10, 'PanelsLeftBottom', 20) +
          text(39, 20, label) + text(846, 20, i === 1 ? 1 : 3))) +
      text(312, 333, workspaceNames()[workspaceIndex], 'subheading') +
      button(313, 354, 220, t('Run workspace'), 'Play', 'primary-action', 42) +
      button(541, 358, 114, t('Edit'), 'Pencil') + button(663, 358, 138, t('Duplicate'), 'Copy') +
      button(810, 358, 98, t('Delete'), 'Trash2', 'plain') +
      button(312, 407, 86, t('Resources'), '', 'highlight focused', 38) +
      text(420, 426, t('Last launch'), 'muted') + resourceRows(312, 484, 937, 839, false);
  }
  const stepDelay = index => t('Delay: ') + (index === 1 ? 1 : 0.5).toLocaleString(document.documentElement.lang) + t(' s');
  function scenarios() {
    return shell(3) + search(1249) + text(312, 107, t('Scenarios'), 'heading') +
      button(1077, 89, 171, t('Create scenario'), 'Plus') +
      repeat(scenarioNames(), (name, i) =>
        box(317, 145 + i * 73, 357, 62, i === scenarioIndex ? 'highlight' : '',
          repeat([12, 32, 52], x => mark(x, 21, 'PanelTop', 19)) +
          text(76, 22, name) + text(76, 40, t('Applications: 3')))) +
      text(699, 151, scenarioNames()[scenarioIndex], 'subheading') +
      button(700, 173, 190, t('Run scenario'), 'Play', 'primary-action', 42) +
      button(1121, 177, 127, t('Stop'), 'Square', 'disabled') +
      text(711, 248, t('Application'), 'muted') + text(985, 248, t('Step status'), 'muted') + line(699, 267, 550) +
      box(707, 294, 1, 132, 'line') +
      repeat(scenarioItems[scenarioIndex], (name, i) => {
        const y = [294, 354, 426][i];
        return box(704, y - 3, 7, 7, 'node') + mark(727, y - 8, 'PanelTop', 16) +
          text(749, y - (i ? 9 : 0), (i + 1) + '. ' + name) +
          (i ? text(749, y + 9, stepDelay(i)) : '') + text(985, y, t(scenarioDone ? 'Completed' : 'Waiting'));
      }) +
      button(700, 738, 114, t('Edit'), 'Pencil') + button(827, 738, 105, t('Delete'), 'Trash2', 'plain danger') +
      button(1082, 738, 166, t('Check again'), 'RefreshCw');
  }
  function editor() {
    return text(12, 20, t('Workspace name'), 'muted') +
      field(12, 34, 678, t('Website'), 'focused') + text(12, 94, t('Add to workspace'), 'subheading') +
      repeat([t('Application'), t('File'), t('Folder'), t('Link'), t('Browser set')], (label, i) =>
        button(13 + i % 2 * 342, 111 + Math.floor(i / 2) * 42, i === 4 ? 676 : 334, label,
          ['PanelTop', 'File', 'Folder', 'ExternalLink', 'ExternalLink'][i])) +
      paragraph(12, 251, 678, t('Drag a row to change the order. Uncheck a resource to skip it at launch.'), 'muted') +
      resourceRows(12, 320, 678, 579, true) + button(13, 484, 114, t('Edit'), 'Pencil') +
      button(135, 484, 95, t('Remove'), 'Trash2') + button(589, 484, 46, '', 'ChevronUp', 'disabled') +
      button(643, 484, 46, '', 'ChevronDown') + button(484, 526, 122, t('Save'), 'Save', 'primary-action', 42) +
      button(614, 530, 75, t('Cancel'));
  }
  function addApp() {
    return mark(19, 22, 'PanelTop', 24, 'accent') + mark(25, 30, 'Plus', 12, 'accent') +
      text(51, 35, t('Add application'), 'heading') + text(19, 70, t('Application file or shortcut'), 'muted') +
      box(19, 82, 436, 95, 'outline') + mark(228, 91, 'Download') +
      text(74, 122, t('Drop an application file or shortcut here')) +
      button(158, 133, 157, t('Choose file…'), 'Folder', 'focused', 36) +
      field(19, 183, 436, t('Or paste a file path'), 'dim') + text(19, 236, t('Name'), 'muted') +
      button(19, 248, 36, '', 'PanelTop', '', 36) + field(63, 248, 392, t('Filled in from the file'), 'dim') +
      mark(24, 299, 'ChevronRight') + text(48, 308, t('More options')) + scroll(458, 65, 239) +
      button(292, 337, 91, t('Add'), '', 'muted', 42) + button(391, 341, 75, t('Cancel'));
  }
  const steps = [
    ['Search', 'Find it in a few keystrokes',
      'Search by name, alias or filename. Add #work to narrow results or -#games to exclude a tag. Quick search can also browse a path or calculate an expression.',
      '#work browser · (2 + 3) * 4'],
    ['LayoutGrid', 'Make the library yours',
      'Add an application from a file or find installed applications. Edit its name, arguments and tags. Use Ctrl or Shift to select several entries and edit them together. Removing an entry keeps its files.',
      'Add → Edit → Tags → Favorites'],
    ['ListOrdered', 'Open your workspace in order',
      "Create a scenario, choose applications and set a delay before each launch. Review problems before starting and follow each step's status. Stop leaves already opened applications running.",
      'Waiting → Delay → Launching → Success'],
    ['Keyboard', 'Keep Fora.Deck close',
      'Settings → Keyboard shortcuts shows your current bindings for the library, quick search and individual applications or scenarios. Settings also contains local data information, profile backups and quick help.',
      'Settings → Keyboard shortcuts / Quick help']
  ];
  function tourStep() {
    const [symbol, title, description, example] = steps[tutorialIndex];
    const progress = t('Step %1 of %2').replace('%1', tutorialIndex + 1).replace('%2', steps.length);
    return { symbol, progress, title: t(title), description: t(description), example: t(example),
      next: t(tutorialIndex === steps.length - 1 ? 'Restart tour' : 'Next') };
  }
  function tutorial() {
    const step = tourStep();
    return text(29, 33, step.progress, 'muted') + mark(31, 59, step.symbol, 46, 'ink') +
      text(29, 141, step.title, 'heading') + paragraph(29, 184, 585, step.description, 'muted') +
      box(29, 276, 584, 54, 'inspector outline') + text(46, 303, step.example, 'subheading') +
      button(30, 437, 64, t('Back'), '', tutorialIndex ? '' : 'disabled') +
      button(441, 433, 171, step.next, '', 'primary-action', 42);
  }
  function tourBlock() {
    const step = tourStep();
    return muted(step.progress) + icon(step.symbol, 36) + heading(step.title) + '<p>' + step.description + '</p>' +
      row(step.example, 'outline inspector') +
      row(control('back', t('Back'), 'control', tutorialIndex ? '' : 'disabled') +
        control('next', step.next, 'control primary-action end'), 'footer-row-deck');
  }
  function quickSearch() {
    return box(12, 7, 496, 153, 'panel') + field(17, 12, 450, icon('Search', 12) + (fileMode ? t('Physics') : t('@website')) + icon('CircleX', 12), 'focused query') +
      mark(482, 26, 'LayoutGrid', 12) + line(18, 53, 486) + box(17, 55, 143, 27, 'control') +
      button(20, 57, 83, t('Applications'), '', fileMode ? '' : 'highlight', 23) +
      button(104, 57, 54, t('Files'), '', fileMode ? 'highlight' : '', 23) +
      box(19, 86, 483, 42, 'nav-row active') + mark(29, 95, fileMode ? 'File' : 'PanelsLeftBottom', 24) +
      text(64, 101, (fileMode ? t('Physics') + '.pdf' : t('Website'))) + text(64, 115, t(fileMode ? 'File' : 'Run workspace · 3 resources'), 'dim tiny') +
      button(457, 98, 34, 'Alt+1', '', 'muted tiny', 16) +
      text(18, 147, t('↑↓ Select    Enter Open    Esc Close    Ctrl+Alt+Space Quick search'), 'tiny muted');
  }
  function firefox() {
    return text(14, 21, t('Choose links from Webkite'), 'import-title') +
      button(14, 37, 220, t('Read saved tabs'), 'PanelsLeftBottom', '', 26) + text(14, 75, selectionLabel(), 'muted') +
      text(23, 99, t('Title'), 'muted') + text(258, 99, t('Web address'), 'muted') + line(14, 113, 470) +
      repeat(['handout', 'notes', 'unselected'], (name, i) => box(14, 114 + i * 26, 470, 25, i ? 'stripe' : 'highlight',
        box(8, 7, 10, 10, 'check', selectedTabs.has(i) ? icon('Check', 10) : '') + mark(23, 6, 'Globe', 12) + text(39, 13, tabNames()[i]) +
        text(243, 13, 'http://127.0.0.1:43367/' + name + '.html'))) +
      button(185, 328, 220, t('Add selected links'), 'Plus', 'muted', 32) + button(417, 331, 67, t('Cancel'), 'X', 'focused', 26);
  }


  function settings() {
    const tabs = [t('General'), t('Appearance settings'), t('Keyboard shortcuts'), t('Library'), t('Profile'), t('Local data'),
      t('File search'), t('Plugins'), t('Update'), t('Quick help'), t('About')];
    const icons = ['Settings', 'Palette', 'Keyboard', 'LayoutGrid', 'UserRound', 'Database',
      'FileSearch', 'Plug', 'RefreshCw', 'CircleHelp', 'Info'];
    return text(25, 37, t('Settings'), 'heading') +
      text(25, 76, t('Fora.Deck appearance, behavior, and features'), 'muted') +
      box(25, 100, 173, 509, 'clip sidebar', repeat(tabs, (label, i) => navItem(1, 5 + i * 48, 172, icons[i], label, i === 1))) +
      scroll(200, 106, 479) + box(31, 612, 152, 6, 'scrollbar') + box(225, 100, 712, 520, 'outline') +
      scroll(915, 119, 470) + text(262, 143, t('Appearance'), 'subheading') + text(262, 182, t('Theme'), 'muted') +
      select(262, 202, 626, themeName()) + box(264, 264, 18, 18, 'field') + text(290, 273, t('Windows 11 system window material')) +
      paragraph(262, 309, 620, t('Windows 10 uses a standard opaque frame. The list and text remain opaque.'), 'muted') +
      text(262, 354, t('Text size'), 'muted') + select(262, 375, 626, '100%') +
      text(262, 440, t('Visible results in quick search'), 'muted') +
      box(263, 464, 590, 4, 'track') + box(263, 464, (resultLimit - 1) * 41, 4, 'track-fill') + box(263 + (resultLimit - 1) * 41, 461, 11, 11, 'thumb') + text(870, 469, resultLimit) +
      paragraph(262, 500, 620, t('Scroll to see more results. The height is limited by the screen size.'), 'muted') +
      box(264, 544, 18, 18, animations ? 'check primary-action' : 'field', animations ? icon('Check', 14) : '') + text(290, 553, t('Enable interface animations')) +
      text(262, 589, t('Short, smooth transitions follow available system animation settings.'), 'muted') +
      button(755, 638, 98, t('Save'), '', 'primary-action', 42) + button(861, 642, 75, t('Cancel'));
  }

  const views = {
    'library-cards': [1282, 801, library],
    'library-list': [1282, 801, library],
    'app-details': [1282, 801, library],
    'library-search': [1282, 801, library],
    'add-application': [486, 398, addApp],
    'workspace-search': [525, 172, quickSearch],
    'quick-tutorial': [642, 501, tutorial],
    workspaces: [1282, 801, workspaces],
    'workspace-editor': [702, 581, editor],
    'firefox-import': [493, 374, firefox],
    'launch-scenarios': [1282, 801, scenarios],
    'appearance-settings': [962, 701, settings]
  };

  // Page previews flow at reading size. The header shows the full library layout.
  const themeName = () => '<span class="theme-light">' + t('Light') + '</span><span class="theme-dark">' + t('Dark') + '</span>';
  const row = (content, style = '') => `<div class="deck-row ${style}">${content}</div>`;
  const action = (label, name, style = '') => row(icon(name) + label, 'control ' + style);
  const input = (label, style = '') => row(label, 'field ' + style);
  const heading = (label, name, end = '') => row(icon(name, 23) + '<strong>' + label + '</strong>' + end, 'block-heading');
  const muted = value => '<span class="muted">' + value + '</span>';
  const run = label => action(label, 'Play', 'primary-action');
  const searchBar = (value = '') => input(icon('Search') + (value || t('Search, calculate or enter a path')) +
    (value ? icon('CircleX') : '<kbd>Ctrl+K</kbd>'), value ? 'focused' : 'muted');
  const compactIcon = app => app === 'API Console' ? icon('PanelTop', 28) : icon('Settings', 26);
  const tags = ['Develop', 'Utilities', 'Utilities', 'Create', 'Plan', 'Plan', 'Utilities', 'Create', 'Develop', 'Create'];
  // Demo state is local to this page. Never interpolate search input into markup.
  const favorites = new Set([2, 3, 4]);
  const searches = new Map([['library-search', 'Desk']]);
  const libraryModes = new Map([['library-list', true]]);
  let tutorialIndex = 0;
  let workspaceIndex = 0;
  let scenarioIndex = 0;
  let scenarioDone = false;
  let running = false;
  const selectedTabs = new Set();
  let linksAdded = false;
  let fileMode = false;
  let resultLimit = 5;
  let animations = true;
  const tabNames = () => [t('Fora QA handout'), t('Fora QA notes'), t('Fora QA unselected')];
  const selectionLabel = () => t('%1 · %2 selected').replace('%1', t('Saved tabs')).replace('%2', selectedTabs.size);
  const control = (key, content, style = '', attrs = '') =>
    `<button type="button" class="deck-row ${style}" data-example="${key}" ${attrs}>${content}</button>`;
  const star = i => control('star-' + i, icon('Star'), favorites.has(i) ? 'favorite' : 'dim',
    `aria-label="${t('Favorite')}: ${applications[i]}" aria-pressed="${favorites.has(i)}"`);
  function libraryBlock(view) {
    const listMode = libraryModes.get(view);
    return input(icon('Search') + '<input type="search" autocomplete="off" aria-label="' + t('Search') +
      '" placeholder="' + t('Search, calculate or enter a path') + '">', 'library-query') +
      heading(t('Library'), '', '<span class="muted" aria-live="polite"></span>' +
        control('layout', icon(listMode ? 'ListFilter' : 'LayoutGrid') + (listMode ? t('List') : t('Cards')),
          'control end', 'aria-label="' + (listMode ? t('Switch to cards') : t('Switch to list')) + '"')) +
      '<div class="' + (listMode ? 'deck-list' : 'deck-cards') + '"></div>';
  }

  const appStatus = app => t(running && app === 'API Console' ? 'Running' : 'Not running');
  function matchingApps(view) {
    const terms = (searches.get(view) || '').toLowerCase().trim().split(/\s+/);
    return applications.map((_, i) => i).filter(i => {
      const tag = '#' + t(tags[i]).toLowerCase();
      return terms.every(term => {
        if (term.startsWith('-#')) return tag !== term.slice(1);
        if (term.startsWith('#')) return tag === term;
        return applications[i].toLowerCase().includes(term);
      });
    });
  }
  function filterLibrary(target, view) {
    const list = libraryModes.get(view);
    const matches = matchingApps(view);
    target.querySelector('[aria-live]').textContent = matches.length;
    target.querySelector('.deck-cards, .deck-list').innerHTML = !matches.length ? muted(t('No results')) :
      repeat(matches.slice(0, 6), (i, position) => {
        const app = applications[i];
        const status = muted(appStatus(app));
        if (list) return row(star(i) + compactIcon(app) + app + status);
        return '<div class="deck-tile' + (position ? '' : ' selected') + '">' +
          row(compactIcon(app) + '<span class="end"></span>' + star(i)) +
          '<b>' + app + '</b><span class="tag">#' + t(tags[i]) + '</span>' + status + '</div>';
      });
  }

  const resourceList = items => repeat(items, name => {
    const link = name === 'Pixraft' || name === t('API documentation');
    const folder = name === t('Project folder');
    return row(icon(link ? 'ExternalLink' : folder ? 'Folder' : 'PanelTop') + name +
      muted(t(link ? 'Link' : folder ? 'Folder' : 'Application')), 'resource');
  });
  const save = () => row(action(t('Save'), 'Save', 'primary-action') + action(t('Cancel')), 'footer-row-deck');
  let savedOrder = [0, 1, 2];
  let order = [...savedOrder];
  const orderedResources = indices => indices.map(id => resources()[id]);
  function editorRows() {
    return repeat(order, (id, index) => {
      const name = resources()[id];
      const move = (direction, label, disabled) => control(direction + '-' + index, icon('Chevron' + direction),
        'move', 'aria-label="' + t(label) + ': ' + name + '"' + (disabled ? ' disabled' : ''));
      return '<div class="deck-row resource" draggable="true" data-position="' + index + '">' +
        icon(['PanelTop', 'Folder', 'ExternalLink'][id]) + name + '<span class="end"></span>' +
        move('Up', 'Move up', !index) + move('Down', 'Move down', index === order.length - 1) + '</div>';
    });
  }
  function moveResource(target, from, to) {
    if (from === to || to < 0 || to >= order.length) return;
    order.splice(to, 0, order.splice(from, 1)[0]);
    showBlock(target, 'workspace-editor', true);
    const direction = to && (to === order.length - 1 || from > to) ? 'Up' : 'Down';
    target.querySelector('[data-example="' + direction + '-' + to + '"]').focus({ preventScroll: true });
  }
  function bindEditor(target) {
    let source;
    const editor = target.firstElementChild;
    editor.ondragstart = event => {
      const item = event.target.closest('[data-position]');
      if (!item) return;
      source = Number(item.dataset.position);
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(source));
    };
    editor.ondragend = () => { source = undefined; };
    editor.ondragover = event => {
      if (source !== undefined && event.target.closest('[data-position]')) event.preventDefault();
    };
    editor.ondrop = event => {
      const item = event.target.closest('[data-position]');
      if (source === undefined || !item) return;
      event.preventDefault();
      moveResource(target, source, Number(item.dataset.position));
    };
  }
  const workspaceNames = () => [t('Website'), t('Project kickoff'), t('Weekly planning')];
  const scenarioNames = () => [t('Design review'), t('Development session'), t('Weekly planning')];
  const workspaceItems = () => [orderedResources(savedOrder), ['Markdown Desk'], ['Draft Notes', 'Focus Timer', t('API documentation')]];
  const scenarioItems = [['Chatbud', 'Pixraft', 'Noteoak'], ['API Console', 'Signal Terminal', 'Markdown Desk'], ['Draft Notes', 'Atlas Browser', 'Focus Timer']];
  const choice = (type, index, symbol, label, count, selected) => control(type + '-' + index,
    icon(symbol) + label + muted(count), 'resource' + (index === selected ? ' highlight focused' : ''),
    'aria-pressed="' + (index === selected) + '"');
  const blocks = {
    'library-cards': libraryBlock,
    'library-list': libraryBlock,
    'library-search': libraryBlock,
    'app-details': () => heading('API Console', 'PanelTop', '<span class="end"></span>' + star(0) + icon('Ellipsis')) +
      muted(t(running ? 'Running' : 'Not running')) + control('launch', icon(running ? 'Square' : 'Play') + t(running ? 'Stop' : 'Launch'), 'control primary-action') + row(t('Tags') + '<span class="end"></span>' + icon('Pencil') + t('Edit')) +
      '<span>#' + t('Develop') + '</span>' + muted(t('Application path')) + '<span>' + t('Path hidden') + '</span>' +
      row(action(t('Copy path'), 'Copy') + action(t('Open folder'), 'Folder'), 'wrap-actions') +
      action(t('Edit'), 'Pencil') + action(t('Remove from library'), 'Trash2', 'plain danger'),
    'add-application': () => heading(t('Add application'), 'PanelTop') + muted(t('Application file or shortcut')) +
      '<div class="outline drop-file">' + icon('Download', 22) + t('Drop an application file or shortcut here') +
      action(t('Choose file…'), 'Folder', 'focused') + '</div>' + input(t('Or paste a file path'), 'muted') +
      muted(t('Name')) + input(icon('PanelTop') + t('Filled in from the file'), 'muted') +
      row(icon('ChevronRight') + t('More options')) + row(action(t('Add'), '', 'disabled') + action(t('Cancel')), 'footer-row-deck'),
    'workspace-search': () => searchBar(fileMode ? t('Physics') : t('@website')) + row(choice('apps', 0, '', t('Applications'), '', Number(fileMode)) + choice('files', 1, '', t('Files'), '', Number(fileMode))) +
      row(icon(fileMode ? 'File' : 'PanelsLeftBottom', 24) + '<div>' + (fileMode ? t('Physics') + '.pdf' : t('Website')) + '<br>' + muted(fileMode ? t('File') : t('Run workspace · 3 resources')) + '</div><kbd>Alt+1</kbd>', 'nav-row active') +
      row(t('↑↓ Select   Enter Open   Esc Close'), 'muted shortcuts') + muted(t('Ctrl+Alt+Space Quick search')),
    'quick-tutorial': tourBlock,
    workspaces: () => heading(t('Workspaces')) +
      row(action(t('New workspace'), 'Plus', 'primary-action') + action(t('Capture open windows'), 'Copy', 'wide-only')) +
      repeat(workspaceNames(), (name, i) =>
        choice('workspace', i, 'PanelsLeftBottom', name, i === 1 ? 1 : 3, workspaceIndex)) +
      row(run(t('Run workspace')) + action(t('Edit'), 'Pencil', 'wide-only')) +
      '<b>' + t('Resources') + '</b>' + resourceList(workspaceItems()[workspaceIndex]),
    'workspace-editor': () => muted(t('Workspace name')) + input(t('Website'), 'focused') +
      '<b>' + t('Add to workspace') + '</b><div class="resource-types">' +
      repeat([t('Application'), t('File'), t('Folder'), t('Link'), t('Browser set')], (label, i) =>
        action(label, ['PanelTop', 'File', 'Folder', 'ExternalLink', 'ExternalLink'][i])) + '</div>' +
      muted(t('Drag a row to change the order.')) + editorRows() +
      row(control('saveOrder', icon('Save') + t('Save'), 'control primary-action') + control('undoOrder', t('Cancel'), 'control'), 'footer-row-deck'),
    'firefox-import': () => heading(t('Choose links from Webkite')) +
      row(action(t('Read saved tabs'), 'PanelsLeftBottom')) + muted(linksAdded ? t('Links added') : selectionLabel()) +
      repeat(['handout', 'notes', 'unselected'], (name, i) =>
        control('tab-' + i, icon(selectedTabs.has(i) ? 'Check' : 'Square', 15) + icon('Globe') + '<div>' + tabNames()[i] + '<br>' +
          muted('http://127.0.0.1:43367/<wbr>' + name + '.html') + '</div>', 'resource' + (selectedTabs.has(i) ? ' highlight' : ''), 'aria-pressed="' + selectedTabs.has(i) + '"')) +
      row(control('addLinks', icon('Plus') + t('Add selected links'), 'control primary-action', selectedTabs.size ? '' : 'disabled') + control('reset', icon('X') + t('Cancel'), 'control focused'), 'footer-row-deck'),
    'launch-scenarios': () => heading(t('Scenarios'), 'ListOrdered', action(t('Create scenario'), 'Plus', 'wide-only end')) +
      repeat(scenarioNames(), (name, i) =>
        choice('scenario', i, 'PanelTop', name, t('Applications: 3'), scenarioIndex)) +
      row(control('run', icon(scenarioDone ? 'RefreshCw' : 'Play') + t(scenarioDone ? 'Check again' : 'Run scenario'), 'control primary-action')) +
      repeat(scenarioItems[scenarioIndex], (name, i) =>
        row(icon('PanelTop') + '<div>' + (i + 1) + '. ' + name +
          (i ? '<br>' + muted(stepDelay(i)) : '') + '</div>' + muted(t(scenarioDone ? "Completed" : "Waiting")), 'resource')),
    'appearance-settings': () => heading(t('Appearance'), 'Palette') + muted(t('Theme')) +
      input(themeName() + icon('ChevronDown'), 'select') + row(icon('Square') + t('Windows 11 system window material')) +
      muted(t('Text size')) + input('100%' + icon('ChevronDown'), 'select') +
      muted(t('Visible results in quick search')) + row('<input type="range" min="1" max="15" value="5" aria-label="' + t('Visible results in quick search') + '"><output>5</output>') +
      '<label class="deck-row"><input type="checkbox" checked>' + t('Enable interface animations') + '</label>' + save()
  };

  function bindBlock(target, view) {
    if (view === 'workspace-editor') bindEditor(target);
    const query = target.querySelector('input[type="search"]');
    if (query) {
      query.value = searches.get(view) || '';
      filterLibrary(target, view);
      query.oninput = () => {
        searches.set(view, query.value);
        filterLibrary(target, view);
      };
    }
    const slider = target.querySelector('input[type="range"]');
    if (slider) {
      const checkbox = target.querySelector('input[type="checkbox"]');
      checkbox.checked = animations;
      checkbox.onchange = () => { animations = checkbox.checked; };
      slider.value = slider.nextElementSibling.value = resultLimit;
      slider.oninput = () => { resultLimit = slider.nextElementSibling.value = slider.value; };
    }
    target.onclick = event => {
      const button = event.target.closest('[data-example]');
      if (!button) return;
      const key = button.dataset.example;
      const [command, index] = key.split('-');
      const i = Number(index);
      switch (command) {
        case 'star': {
          if (favorites.has(i)) favorites.delete(i);
          else favorites.add(i);
          const active = favorites.has(i);
          button.classList.toggle('favorite', active);
          button.classList.toggle('dim', !active);
          button.setAttribute('aria-pressed', active);
          return;
        }
        case 'layout': libraryModes.set(view, !libraryModes.get(view)); break;
        case 'launch': running = !running; break;
        case 'next': tutorialIndex = (tutorialIndex + 1) % steps.length; break;
        case 'back': tutorialIndex = Math.max(0, tutorialIndex - 1); break;
        case 'Up': return moveResource(target, i, i - 1);
        case 'Down': return moveResource(target, i, i + 1);
        case 'saveOrder': savedOrder = [...order]; break;
        case 'undoOrder': order = [...savedOrder]; break;
        case 'workspace': workspaceIndex = i; break;
        case 'scenario': scenarioIndex = i; scenarioDone = false; break;
        case 'run': scenarioDone = !scenarioDone; break;
        case 'addLinks': linksAdded = true; break;
        case 'files': fileMode = true; break;
        case 'apps': fileMode = false; break;
        case 'tab':
          linksAdded = false;
          if (selectedTabs.has(i)) selectedTabs.delete(i);
          else selectedTabs.add(i);
          break;
        case 'reset': linksAdded = false; selectedTabs.clear(); break;
        default: return;
      }
      showBlock(target, view, true);
      target.querySelector('[data-example="' + (key === 'back' && !tutorialIndex ? 'next' : key) + '"]')?.focus({ preventScroll: true });
    };
  }

  function showBlock(target, view, refresh = false) {
    const changed = target.dataset.viewName !== view;
    if (!changed && !refresh && target.lang === document.documentElement.lang) return;
    // Keep the animated container mounted during interactions within a slide.
    if (changed) {
      const block = document.createElement('div');
      block.className = 'deck deck-block';
      target.replaceChildren(block);
      target.dataset.viewName = view;
    }
    target.lang = document.documentElement.lang;
    target.firstElementChild.innerHTML = blocks[view](view);
    bindBlock(target, view);
  }

  function attach(container, target) {
    let current;
    function fit() {
      if (!current || !container.clientWidth) return;
      const [width, height] = views[current];
      const scale = Math.min(1, container.clientWidth / width, container.clientHeight / height);
      target.style.width = width * scale + 'px';
      target.style.height = height * scale + 'px';
      target.firstElementChild.style.transform = 'scale(' + scale + ')';
    }
    new ResizeObserver(fit).observe(container);
    return {
      show(view) {
        target.lang = document.documentElement.lang;
        current = view;
        const [width, height, render] = views[view];
        // All markup comes from the fixed local window definitions above.
        target.innerHTML = box(0, 0, width, height, 'deck ' + view, render(view));
        const query = target.querySelector('.query-value');
        if (query) query.textContent = searches.get(view);
        fit();
      }
    };
  }

  const appBase = new URL('apps/', document.currentScript.src);
  function renderWindow() {
    const target = document.querySelector('[data-window]');
    const workspace = target.dataset.window === 'workspaces';
    const apps = [['codefin', 'Codefin'], ['pixraft', 'Pixraft'], ['webkite', 'Webkite'],
      ['chatbud', 'Chatbud'], ['tunepond', 'Tunepond'], ['noteoak', 'Noteoak']];
    const sidebar = row(logo + 'Fora.Deck', 'window-brand') +
      repeat(navigation(), ([symbol, label], i) =>
        row(icon(symbol) + label, 'nav-row' + (i === (workspace ? 4 : 0) ? ' active' : '')));
    const content = workspace
      ? heading(t('Workspaces'), 'PanelsLeftBottom') +
        row(icon('PanelsLeftBottom') + t('Website') + '<span class="end">3</span>', 'nav-row active') +
        '<strong>' + t('Resources') + '</strong>' + resourceList(resources()) + run(t('Run workspace'))
      : heading(t('Library'), 'LayoutGrid', '<span class="end">' + icon('ListFilter') + '</span>') +
        '<div class="window-grid">' + repeat(apps, ([file, name], i) =>
          '<div><img alt="" src="' + appBase + file + '.svg">' + name +
          (i === 1 || i === 3 || i === 5 ? '<span class="favorite">' + icon('Star') + '</span>' : '') + '</div>') + '</div>';
    target.innerHTML = '<div class="deck deck-block window-frame"><div>' + sidebar +
      '</div><div>' + searchBar() + content + '</div></div>' +
      (workspace ? '' : '<div class="deck deck-block window-query">' + searchBar(t('@website')) +
        row(icon('PanelsLeftBottom') + '<div>' + t('Website') + '<br>' +
          muted(t('Run workspace · 3 resources')) + '</div><kbd>Alt+1</kbd>', 'nav-row active') + '</div>');
  }
  localizationReady.then(renderWindow);
  document.addEventListener('site-language-change', renderWindow);

  return { attach, showBlock };
})();
