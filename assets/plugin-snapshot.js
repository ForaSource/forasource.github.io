'use strict';

// ForaSource/Fora.Deck.Plugins at d41bb484a5f091590337e85c65b79632ae187d16
// Each sha identifies the complete plugin directory, including its README.
const pluginSnapshot = [
  {
    "sha": "1478e11b6776328c753f6fde458c65a88e33f4bd",
    "id": "forasource.alias-inspector",
    "name": "Alias Inspector",
    "name_ru": "Проверка псевдонимов",
    "author": "ForaSource",
    "description": "Find aliases shared by applications or matching another application’s name.",
    "description_ru": "Найдите общие псевдонимы и совпадения с названиями других приложений.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  },
  {
    "sha": "705b3bb1ca603e2de4677e04c45312c8b2862ac3",
    "id": "forasource.filter-twins",
    "name": "Filter Twins",
    "name_ru": "Дубликаты фильтров",
    "author": "ForaSource",
    "description": "Group saved filters with identical criteria and sorting.",
    "description_ru": "Найдите сохранённые фильтры с одинаковыми условиями и сортировкой.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  },
  {
    "sha": "8d20046607a72112fa93c7232cada288bf48e8ac",
    "id": "forasource.lucky-pick",
    "name": "Lucky Pick",
    "name_ru": "Случайный выбор",
    "author": "ForaSource",
    "description": "Draw an application from the library or favorites without repeats within a round.",
    "description_ru": "Выбирайте случайное приложение из библиотеки или избранного без повторов в пределах раунда.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  },
  {
    "sha": "8266755c2994b1334496cf0dde319bdc3a29bbb0",
    "id": "forasource.midnight-ice",
    "name": "Midnight Ice",
    "name_ru": "Полночный лёд",
    "author": "ForaSource",
    "description": "A deep blue theme with ice-blue highlights and a crisp selection marker.",
    "description_ru": "Глубокая тёмно-синяя тема с ледяными акцентами и контрастным выделением.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js",
    "theme_name": "Midnight Ice",
    "theme_name_ru": "Полночный лёд"
  },
  {
    "sha": "f3f38755746a63c2693642378bc39715c3b622bf",
    "id": "forasource.paper",
    "name": "Paper",
    "name_ru": "Бумага",
    "author": "ForaSource",
    "description": "A warm ivory theme with graphite text and evergreen accents.",
    "description_ru": "Светлая тема с тёплым белым фоном, графитовым текстом и зелёными акцентами.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js",
    "theme_name": "Paper",
    "theme_name_ru": "Бумага"
  },
  {
    "sha": "9fa4a69e8e7077f7514c6b2a937731227b0a6fff",
    "id": "forasource.tag-map",
    "name": "Tag Map",
    "name_ru": "Карта тегов",
    "author": "ForaSource",
    "description": "Rank tags by usage and find unused tags and untagged applications.",
    "description_ru": "Сравните популярность тегов, найдите пустые теги и приложения без тегов.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  },
  {
    "sha": "379ed4200ee5772baa618a0f82fb6140851b8af1",
    "id": "forasource.tag-starter",
    "name": "Tag Starter",
    "name_ru": "Наборы тегов",
    "author": "ForaSource",
    "description": "Create missing tags for development, gaming and creative work, one confirmation at a time.",
    "description_ru": "Добавляйте недостающие теги для разработки, игр и творчества с отдельным подтверждением каждого тега.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  },
  {
    "sha": "dac52291c19a33ee5752c49fde9f36ec75a2d959",
    "id": "forasource.violet-mark",
    "name": "Violet Mark",
    "name_ru": "Фиолетовый акцент",
    "theme_name": "Violet Mark",
    "theme_name_ru": "Фиолетовый акцент",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js",
    "author": "ForaSource",
    "description": "An official dark violet theme for Fora.Deck, developed by ForaSource.",
    "description_ru": "Тёмная тема с фиолетовыми акцентами и собственными значками интерфейса."
  },
  {
    "sha": "df2e1270ac32e04af2c7229c1ea71c190c6d04ac",
    "id": "forasource.workspace-radar",
    "name": "Workspace Radar",
    "name_ru": "Обзор рабочих пространств",
    "author": "ForaSource",
    "description": "Rank workspaces by item count and find empty ones.",
    "description_ru": "Сравните рабочие пространства по размеру и найдите пустые.",
    "version": "1.0.0",
    "api_version": 1,
    "kind": "js"
  }
];
