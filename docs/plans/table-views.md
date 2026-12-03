# План: режимы отображения таблицы — Calendar и Kanban

Рабочий трекер фичи. Отмечаем `[x]` по мере готовности; после завершения всех шагов файл удаляется
(правила и решения к тому моменту живут в `docs/architecture.md`, `decisions.md`, `limitations.md`).

Источник: `docs/design/Clients Table.dc.html` (режимы Calendar и Kanban, десктоп и мобильный).

---

## Принятые решения

| Вопрос                     | Решение                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Week / Day в календаре     | Только **Month**, переключателя Month/Week/Day нет.                                                                                    |
| Цвет чипов и точек         | Селект **«Colour»** рядом с «By»: любое SELECT-поле с одним значением или «None» (нейтральные чипы). Личная настройка календаря.       |
| Расхождения с макетом      | **Сначала правим макет**: чипы 24px, кнопки 36px, `⋯` колонки = «Hide column», «Outside this month» — текст + «N without a date».      |
| Чьи настройки режима       | **Личные** (участник × таблица), как column layout. SSR рисует выбранный режим сразу; ссылка открывает у получателя его режим.         |
| Где позиция календаря      | URL `calendarDate=YYYY-MM-DD` (replace). CamelCase не совпадёт ни с одним ключом поля (`^[a-z0-9_]+$`) — новых reserved-коллизий нет.  |
| Поля для календаря         | DATE с точностью `day`, DATETIME, колонки записи Created / Updated (только чтение).                                                    |
| Поля для канбана           | SELECT с одним значением. Колонки = `choices` в их порядке и цвете + колонка «No {field}».                                             |
| Порядок карточек / записей | Текущая сортировка из URL; внутри дня для DATETIME — по времени. Ручного порядка в колонке нет (нужен rank — вне scope).               |
| Поля на карточке / чипе    | Из column layout: заголовок = первая видимая колонка, далее до 3 видимых полей + номер записи. Чип календаря = первая видимая колонка. |
| Drag-and-drop              | Свой, на pointer events, только мышь/перо. Touch и клавиатура — меню карточки «Move to…» (WCAG 2.2 SC 2.5.7).                          |

---

## Шаг 0. Обновление макета `docs/design/`

Код не трогаем, пока макет не согласован (CLAUDE.md §8: расхождение решается правкой reference).

- [x] Переключатель режимов: Table / Calendar / Kanban — без изменений.
- [x] Calendar, десктоп:
  - [x] убрать сегмент Month/Week/Day;
  - [x] добавить селект «Colour» (иконка `palette`) рядом с «By»; «None» — белые чипы с рамкой, без
        точки;
  - [x] чипы 24px высотой, `+N more` — кнопка 24px, открывает диалог дня (заголовок «Sunday,
        6 September», счётчик, строки-кнопки ≥40px: точка, название, бейдж, номер записи);
  - [x] нижняя строка: «Outside this month · N records · M without a date» — обычный текст.
- [x] Calendar, мобильный: тулбар в две строки — «‹ September 2026 › … Today», затем «By» и «Colour»
      поровну по ширине (36px); под сеткой строка «N outside this month · M without a date»;
      сегодняшний день — кольцо акцента, выбранный — заливка; строки дня — кнопки 44px.
- [x] Kanban, десктоп:
  - [x] кнопки `+` и `⋯` в заголовке колонки — 36px (заголовок колонки — `min-height` 36px);
  - [x] `⋯` колонки открывает меню с одним пунктом «Hide column»;
  - [x] в тулбаре — «Hidden columns · N» (тонированная, как «Columns» с изменённым layout),
        видна только при N > 0; поповер «Columns on this board» с чекбоксами и «Show all columns»;
  - [x] на карточке — кнопка `⋯` 36px в строке заголовка (Open, Edit, Move to…, разделитель,
        Delete); на десктопе «Move to…» заменяет меню списком колонок в том же поповере;
  - [x] перетаскивание: исходная карточка — 45% и пунктирная рамка, призрак за курсором
        (тень + рамка), колонка-цель — рамка акцента, в её конце слот «Move to {column}»; нижняя
        строка борда (`aria-live`) — «Moving #168 — release over a column…».
- [x] Kanban, мобильный: вкладки 36px (`role="tablist"`), кнопки заголовка 36px, `⋯` карточки;
      «Move to…» — bottom sheet «Move #238 to» со строками 44px; «Hidden columns» — кнопка-иконка
      с числом.
- [x] Состояния: «No field chosen» (селект «By»/«Group by» с плейсхолдером «Choose a field»,
      навигации и «Colour» нет, пустое состояние с кнопкой «Choose a field»), «No eligible field»
      (только Kanban; тулбара нет, ссылка «Open table settings»), loading-скелетон (счётчики
      скрыты), ошибка — `BaseErrorBanner` + Retry. В макете — переключатель «State» над
      Desktop/Mobile.
- [x] Проверено через `preview_start` на `design` при 1280px и в мобильном кадре: меню, «Move to…»,
      перетаскивание, диалог дня, Colour → None, все состояния.

Решения, принятые по ходу шага 0:

- **У календаря всегда есть подходящее поле** — Created и Updated есть у каждой таблицы, поэтому
  «нет подходящих полей» бывает только у Kanban. Календарь знает лишь «поле не выбрано».
- **Колонка «No {field}» стоит первой**, её заголовок приглушён; её можно скрыть, как любую другую.
- **«Move to…» перечисляет** все колонки, кроме текущей, включая скрытые пользователем, но не
  исключённые фильтром по полю группировки (такая колонка не видна на борде; перенос туда спрятал
  бы карточку).
- **Счётчик колонки** — число записей с учётом фильтров и поиска; «Load N more» — по 10, не больше
  остатка.

---

## Шаг 1. Пригодность полей (shared + server registries)

Без `switch` по типу: флаги живут в модулях типа (CLAUDE.md §9).

- [x] `shared/field-types/types.ts`: в `IFieldTypeModule` два слота:
  - `calendar: ((field: IField) => boolean) | null` — может ли поле ставить запись на день
    (DATE: `readDatePrecision(field) === 'day'`; DATETIME: `() => true`; прочие `null`);
  - `board: boolean` — может ли поле группировать записи в колонки (SELECT `true`, прочие `false`).
- [x] Прописать слоты во всех модулях `shared/field-types/*.ts` (registry заставит — `Record` тотален).
- [x] Резолверы в `shared/field-types/` (или `shared/utils/`, по слою):
  - `canDateRecords(field)` — слот не `null`, вернул `true`, `!isMultiValue(field)`;
  - `canGroupRecords(field)` — `board && !isMultiValue(field)`;
  - `canColourRecords(field)` — то же, что `canGroupRecords` (у поля есть `choices` с цветом).
  - Колонки Created / Updated для календаря — через `RECORD_COLUMNS` (не поле): отдельный
    список ключей календарных record-колонок в `shared/constants/`.
- [x] `server/db/field-types/types.ts`: в `IFieldSqlModule.sql` слот `dayExpr: ((field) => Prisma.Sql) | null`:
  - DATE → `expr`; DATETIME → `left(expr, 10)`; прочие `null`;
  - `RECORD_COLUMN_SQL` для `createdAt` / `updatedAt` → `("createdAt" AT TIME ZONE 'UTC')::date::text`.
- [x] Spec в `registry.spec.ts`: `dayExpr` не `null` ровно там, где `calendar` не `null`.
- [x] Unit-тесты резолверов: DATE month/year → `false`; multi SELECT → `false`; AUTHOR → `false`.

Решения, принятые по ходу шага 1:

- **Резолверы — в `shared/field-types/table-view.ts`**, константа `CALENDAR_RECORD_COLUMN_KEYS` —
  в `shared/constants/table-view.ts` (туда же лягут `BOARD_COLUMN_PAGE`, `CALENDAR_DAY_PREVIEW`).
  Колонки Created / Updated собраны `buildRecordColumn` как DATE без опций, так что
  `canDateRecords` их и так пропускает; список ключей нужен схеме шага 2.
- **`dayExpr` — слот `IFieldSqlRules`**, не модуля: у multi-правил он `null`, `sqlFor` решает
  кардинальность сам. `DATE_SQL` переименован в `MOMENT_SQL` (общий для DATE/DATETIME/TIME,
  `dayExpr: null`; DATE и DATETIME дописывают свой) — ссылки в `architecture.md` и
  `decisions.md` обновлены.
- **Created / Updated → `"createdAt"::date::text`, без `AT TIME ZONE 'UTC'`:** колонки —
  `TIMESTAMP(3)` без зоны, хранят UTC; `AT TIME ZONE` превратил бы их в `timestamptz`, и `::date`
  взял бы зону сессии. Голый `::date` — UTC-день и совпадает с фильтром (`expr`).
- **Новый `toDayExpr(field)` в `record-sql.ts`** — резолвер дня (record-колонка или `sqlFor`),
  чтобы `dayExpr` у `RECORD_COLUMN_SQL` кто-то читал; им воспользуется шаг 6.
- Перечисление новых слотов в `CLAUDE.md` §9 и `architecture.md` §3 — в шаге 7, как в плане.

---

## Шаг 2. Личные настройки режима: модель, API, стор

- [x] Prisma: модель `TableViewSettings`
  - `workspaceId`, `memberId`, `tableId`; FK как у `TableColumnLayout` (workspace в обоих, `Cascade`);
  - `view TableViewKind` (enum `TABLE | CALENDAR | BOARD`, default `TABLE`);
  - `config Json` — настройки каждого режима отдельно, чтобы переключение не теряло выбор;
  - `@@id([memberId, tableId])`, `@@index([tableId])`; связь `viewSettings` в `WorkspaceMember` и `Table`.
- [x] Миграция `--create-only` (новая таблица, неразрушающая), проверить SQL.
- [x] `shared/types/view-settings.ts`: `TTableViewKind`, `ITableViewSettings`:
  ```ts
  { view: TTableViewKind,
    calendar: { fieldKey: string | null, colourFieldKey: string | null },
    board: { fieldKey: string | null, hiddenColumns: (string | null)[] } }
  ```
  `hiddenColumns`: значения choices; `null` = колонка «No {field}».
- [x] `shared/validation/view-settings.ts`: zod-схема входа (ключи — паттерн ключа поля или ключ
      календарной record-колонки; `hiddenColumns` ≤ `FIELD_CHOICES_MAX + 1`, без дублей).
- [x] `server/db/view-settings.ts`: `select`, маппер.
- [x] `server/services/view-settings.ts` → `ViewSettingsService`:
  - `getViewSettings` — строка или дефолт; **при чтении** каждый ключ проверяется на пригодность
    против видимых вызывающему полей (`canDateRecords` / `canGroupRecords` / `canColourRecords`);
    непригодный → `null` (поле удалено, скрыто ролью, расширено до multi, сменило точность,
    ключ занят новым полем другого типа);
  - `putViewSettings` — upsert; ключ, которого нет среди **всех** полей таблицы, или непригодный — 400;
    `hiddenColumns` не чистим по choices (переименование choice не должно ронять запись).
- [x] Роуты (фабрика из `server/utils/handler.ts`, право — чтение таблицы, как у column-layout):
      `GET` / `PUT …/tables/[tableAddress]/view-settings`. Типы ответа в `shared/types/api.ts`.
- [x] `app/api/view-settings.ts` + `apiPath`.
- [x] `app/stores/view-settings.ts` (setup): `settings`, `status`, `saveError`; `fetchSettings`,
      `setView`, `setCalendarField`, `setCalendarColourField`, `setBoardField`, `toggleBoardColumn`.
      Запись — по образцу `column-layout`: очередь, по одной, без abort, **никогда до загрузки**,
      откат к `savedSettings` при ошибке. Задержка не нужна (клики, не drag).
- [x] Тесты: unit схемы; service против `prisma-mock` (форма `where`, отбраковка ключей);
      nuxt-spec стора (очередь, откат, запрет записи до загрузки); integration эндпоинтов
      (чужой workspace → 404, скрытое ролью поле → `null` при чтении и 400 при записи).

Решения, принятые по ходу шага 2:

- **`PUT` проверяет ключи по полям, видимым вызывающему**, а не по всем полям таблицы: скрытое
  ролью поле — тот же 400, что и несуществующее (так требует список тестов шага, и ответ ничего не
  выдаёт). Цикл «чтение → запись» это не ломает: `GET` уже вернул такой ключ как `null`, и клиент не
  отправит его обратно.
- **Непригодное поле доски при чтении сбрасывает и `hiddenColumns`**, а `setBoardField` при смене
  поля начинает с пустого списка: скрытые колонки принадлежат полю, на котором их скрыли.
- **Тело `PUT` — настройки целиком**, ответ — `{ settings }` (`IViewSettingsResponse`); `view`
  лежит своей колонкой, остальное — `config` (`viewConfigSchema`, читается parse, не cast).
  Дефолт — `DEFAULT_TABLE_VIEW_SETTINGS` в `shared/constants/table-view.ts`.
- **Очередь записей вынесена в `app/utils/write-queue.ts`** (`createWriteQueue`, второе вхождение
  по DRY); `column-layout` переведён на неё. `FIELD_KEY_PATTERN` переехал в
  `shared/constants/field.ts` по той же причине.
- Сеттеры стора не пишут, если выбор не изменился. В `TRUNCATE` интеграционных/e2e сетапов модель не
  добавлена: как и `TableColumnLayout`, её чистит `CASCADE` от `Table` / `WorkspaceMember`.

---

## Шаг 3. Переключатель режимов и разделение страницы

- [x] Страница `tables/[tableAddress]/index.vue`: `useAsyncData` грузит параллельно таблицу,
      column layout и view settings; затем данные **текущего** режима.
- [x] Тело страницы → три компонента в `app/components/features/records/`:
      `RecordsTableView` (текущая таблица + пагинация + футер), `RecordsCalendarView`, `RecordsBoardView`.
      Обновить `decisions.md` → _The records page is not split further_: у режимов разные потоки
      данных, это разделение покупает изоляцию.
- [x] Переключатель на `BaseSegmented` (иконки `table`, `calendar_month`, `view_kanban`) в тулбаре
      рядом с поиском; ниже `below-compact` — отдельная строка на всю ширину, сегменты поровну.
- [x] Агрегаты (`loadAggregates`) и пагинация — только в Table.
- [x] Модалки (форма, детали, удаление) остаются на странице; после create/update/delete
      перезапрашивается **активный** режим (функция `refreshActiveView`).
- [x] Kanban недоступен (нет ни одного SELECT-поля с одним значением) — сегмент остаётся, режим
      показывает пустое состояние без тулбара, со ссылкой на настройки таблицы (если
      `TABLES_MANAGE`). У календаря такого состояния нет: Created / Updated есть всегда.
- [x] Поле режима не выбрано / стало непригодным — состояние «Choose a field to …» с селектом поля.
- [x] Тесты: nuxt-spec страницы/компонента — переключение пишет настройку, Table не ломается
      (существующие specs зелёные).
- [ ] Шаги 2–3 сливаются только вместе с шагом 4 (никаких «скоро» и мёртвых сегментов).

Решения, принятые по ходу шага 3:

- **Переключатель — `RecordsViewSwitcher`** (читает стор сам) первым в тулбаре, как в макете; ниже
  `below-compact` — своя строка. Пока настройки не загружены (или загрузка упала), его нет: стор не
  пишет до загрузки, сегмент был бы мёртвым. Сбой загрузки — баннер «Your saved view couldn’t be
  loaded, so the table is shown» + «Try again»; сбой записи — баннер, как у column layout.
- **`BaseSegmented` получил иконку сегмента** (`ISegmentedOption.icon`, `aria-hidden`) — специмен в
  `/ui-test/inputs`.
- **Общая рамка Calendar/Board — `RecordsViewFrame`**: `BaseCard`, в шапке подпись + селект поля и
  слот `toolbar` для шагов 4/6; без выбранного (или ставшего непригодным на клиенте) поля — пустое
  состояние с тем же селектом. Подпись календаря — «Dated by», а не «By»: это и имя селекта, «By»
  одно ничего не называет. С выбранным полем тело пока пустое — его заполнят шаги 4 и 6.
- **Пригодность календарных колонок — `toCalendarColumns(fields)` в `shared/utils/table-view.ts`**
  (поля `canDateRecords` + Created/Updated); сервер (`isCalendarKeyEligible`) переведён на неё —
  второе вхождение.
- **Запись не перезапрашивает список вне Table:** `createRecord` / `updateRecord` / `deleteRecord`
  принимают `query | null`; `null` (`listQuery` страницы вне Table) — список не трогается, create
  возвращает `null`. Логика страниц (куда приземлиться) осталась в сторе; `refreshActiveView` после
  записи догружает остальное активного режима (Table — агрегаты; шаги 4/6 добавят свои ветки).
- **`useRecordAggregates` получил `isEnabled`**: вне Table футер сам не перезапрашивается; при
  возврате в Table `loadActiveView` грузит список и агрегаты.
- **Счётчик в «Showing N matching records» и в футере панели фильтров — только в Table**
  (`total: null` скрывает его): у других режимов свои счётчики в тулбаре (шаги 4/6), в макете
  строка чипов без счётчика.
- Ошибочный баннер списка и баннер агрегатов, `setAggregate` переехали в `RecordsTableView`;
  состояние «нет полей» осталось на странице (общее для всех режимов).

---

## Шаг 4. Kanban — чтение

### Сервер

- [x] `server/db/record-board.ts` — SQL доски, один statement над тем же `WHERE` (`buildQueryWhere`):
  - группа: `expr` поля, если значение ∈ `choices`, иначе `NULL` (колонка «No {field}»
    собирает `NULL`, `''` и **осиротевшие** значения после переименования choice);
  - счётчики: `GROUP BY group` — точные;
  - карточки: `row_number() OVER (PARTITION BY group ORDER BY <текущая сортировка>) <= BOARD_COLUMN_PAGE`
    (константа, напр. 20); сортировка — через `buildRecordOrderBy` (с её `join`).
- [x] Если фильтр пользователя стоит на поле группировки — колонки вне фильтра не возвращаются.
- [x] `RecordService.listBoard(tableId, fields, query, groupField, actor)` → `IRecordBoard`:
      `{ columns: { value: string | null, count, records }[], linkedRecords, referencedUsers, referencedFiles }`
      (резолверы те же, что в `listRecords`, батчем по всем карточкам).
- [x] `RecordService.listBoardColumn(…, value, offset)` — следующий срез одной колонки.
- [x] Роуты `GET …/records/board?groupField=&<filters>` и `GET …/records/board-column?groupField=&groupValue=&offset=`
      (параметры camelCase; `groupValue` отсутствует = «No {field}»). Непригодное или невидимое поле — 400.
- [x] Тесты: unit SQL-билдера (форма, параметры биндятся); integration — OWN видит только своё,
      скрытое поле → 400, осиротевшее значение в «No», фильтр по группе скрывает колонки,
      сортировка соблюдается, `offset` второй страницы.

### Клиент

- [x] `app/api/records.ts`: `board`, `boardColumn`.
- [x] `app/stores/record-board.ts`: колонки `shallowRef`, `status`; `fetchBoard`, `loadMoreColumn`
      (дедуп по `id`), `clearState`; при смене таблицы чистит `relations` / `referencedUsers` /
      `referencedFiles`, как `records`; `createLatestRequest` для гонок фильтров.
- [x] `RecordsBoardView`: тулбар («Group by» селект подходящих полей, «N records · M columns»,
      «Hidden columns · N»); горизонтальный скролл колонок 272px; колонка = `<section aria-labelledby>` + `<ul>` карточек; «Load N more»; пустая колонка — заглушка; `⋯` колонки → «Hide column».
- [x] `RecordBoardCard`: заголовок — ссылка на `?detail=` (`useDetailLink`); поля из column layout
      через `cellComponent` (`layout: 'row'`), номер записи моно-шрифтом; пустой заголовок — «Untitled».
- [x] Мобильный (`below-compact`): `BaseTabStrip` (новый kit-компонент: `role="tablist"`, стрелки,
      счётчики, горизонтальный скролл, активная вкладка в зоне видимости) + одна колонка списком.
      Выбранная вкладка — локальное состояние, по умолчанию первая непустая.
- [x] Состояния: скелетон (через `useDelayedFlag`), пустая таблица/фильтр (тексты из
      `useRecordListQuery`), ошибка + Retry.
- [x] `/ui-test`: специмен `BaseTabStrip`.
- [x] Тесты: nuxt-spec стора (дедуп, гонки, очистка при смене таблицы), карточки, `BaseTabStrip`
      (клавиатура).

Решения, принятые по ходу шага 4:

- **Счётчик — `count(*) OVER (PARTITION BY group)`, а не `GROUP BY`**: тот же один statement, что
  и окно `row_number()`, без второго прохода; пустая колонка (0) достраивается в сервисе по
  `choices`. Группа — `CASE WHEN expr IN (choices) THEN expr END`, так что `NULL`, `''` и осиротевшие
  значения падают в «No {field}» (`server/db/record-board.ts`).
- **Одна константа `BOARD_COLUMN_PAGE = 10`** — и первый срез, и каждое «Load N more» (решение шага 0
  «по 10»), вместо «напр. 20» для первого среза: иначе «Load N more» после 20 карточек обещал бы
  срез другого размера. `offset` — `records.length` колонки; дубли по `id` отбрасываются.
- **Фильтр-список по полю группировки** оставляет только названные в нём колонки и убирает «No»
  (`buildBoardColumnValues`).
- **Заголовок карточки — первое показанное поле, которое `canLabelRecords`**, а поле группировки на
  карточке не выводится вовсе (колонка его уже называет); дальше — до 3 показанных колонок layout.
  Поле, которое не может называть запись (relation, file), заголовком не берётся: ссылка оказалась
  бы внутри ссылки заголовка.
- **Общие ответы**: `IRecordReferences` (linkedRecords / referencedUsers / referencedFiles) и
  `resolveRecordReferences` в сервисе — четвёртое вхождение (список, детали, доска, срез);
  `recordColumns` в `server/db/records.ts` — список колонок записи для raw SQL.
- **Стор доски при смене таблицы чистит `relations` и `referencedUsers`**; `referencedFiles` не
  чистится — у него нет `clearState`, он хранится по ключу источника. При смене поля группировки
  колонки сбрасываются (не показываем чужие колонки во время загрузки), при смене фильтра —
  остаются до ответа. Ошибка «Load more» — своя у колонки (`moreStatus`), доска не падает.
- **Все колонки скрыты** — отдельное пустое состояние «Every column is hidden» + «Show all columns»;
  для этого в сторе настроек `showAllBoardColumns()`.
- **Фокус**: «Hide column» → на кнопку «Hidden columns»; «Show all columns» → на селект «Group by»
  (кнопка исчезает); после «Load more» фокус, если потерян, — на первую новую карточку.
- **Десктоп/мобильный — только CSS** (`below-compact`): обе разметки в DOM, SSR не гадает о ширине.
  Ниже compact подпись «Group by» в `RecordsViewFrame` скрыта (имя селекта остаётся в `aria-label`).
- **Новый kit `BaseDot`** (цветная точка колонки/вкладки) — специмен в `/ui-test/display`;
  `BaseTabStrip` — в `/ui-test/navigation`.
- Без шага 5 на доске нет ни drag, ни `+` колонки, ни `⋯` карточки; у колонки меню только с
  «Hide column». Строки §11 для доски добавит шаг 5 (чтение уже покрыто `test/e2e/record-board.spec.ts`).

---

## Шаг 5. Kanban — запись

- [x] Меню карточки `⋯` (`BaseMenu`): Open, Edit, **Move to…**, Delete — каждое по правам
      (`canEditRow`, `canDeleteRow`, поле группы не в `readOnlyFieldIds`, scope `OWN`).
- [x] «Move to…»: список колонок, кроме текущей; «No {field}» отсутствует, если поле `required`;
      ниже `below-compact` — bottom sheet.
- [x] `useCardDrag` (pointer events, `pointerType !== 'touch'`): порог сдвига, «призрак» карточки,
      подсветка колонки-цели, автоскролл по краям доски, Escape отменяет, `prefers-reduced-motion`.
      Не перетаскивается карточка без права записи; «No» не цель при `required`.
- [x] Перенос — `PATCH` записи `{ [groupKey]: value | null }` с `If-Match` (существующий путь,
      сервер сам проверяет `editableFields`, scope, `required`).
- [x] Оптимистично: карточка переезжает, счётчики ±1; ответ сервера заменяет запись. 412 / 403 /
      ошибка → откат, баннер, `fetchBoard`.
- [x] `aria-live`: «Moved #12 to Won» / «Couldn’t move #12: …».
- [x] Фокус: после «Move to…» — на кнопку `⋯` карточки в новой колонке; на мобильном (карточка
      ушла в другую вкладку) — на заголовок текущей колонки.
- [x] `+` в заголовке колонки (если `canCreate`): `RecordFormModal` с новым пропом `initialData`
      (`{ [groupKey]: value }`); после сохранения — `fetchBoard`.
- [x] Тесты: nuxt-spec оптимистичного переноса и отката; `useCardDrag` (порог, Escape, touch игнор);
      e2e: перенос мышью, перенос через меню с клавиатуры, мобильный viewport (вкладки + Move to),
      роль только-чтение не видит Move to; axe и target size.
- [x] `architecture.md` §11: строки чек-листа для канбана.

---

Решения, принятые по ходу шага 5:

- **`PATCH` записи стал частичным** (решение пользователя): `buildRecordPatchSchema` —
  непереданное поле не трогается (merge и так сохранял остальное), переданное проверяется как при
  создании. Раньше схема дополняла отсутствующие поля пустыми — перенос `{ [groupKey]: value }`
  обнулял бы карточку или падал 400 на обязательном поле. Форма по-прежнему шлёт все поля.
- **«Move to…» на десктопе — тот же `BaseMenu`**, содержимое меняется на список колонок (имя меню
  «Move #12 to», шапка `aria-hidden`); для фокуса на первом пункте у default-слота `BaseMenu`
  появился `focusItem`. Ниже compact — отдельный пункт, открывающий `BaseModal` (он уже bottom
  sheet ниже compact); две копии пункта переключаются CSS, как в `RecordRowMenu`.
- **`useCardDrag` живёт в папке `RecordsBoardView/`** (компонент переехал туда же): слушатели на
  самом скроллере колонок, не на `document`; после порога — pointer capture на нём. Escape
  ловится на доске: при старте перетаскивания фокус ставится на `⋯` карточки — так не появляется
  третий `document`-слушатель Escape (`decisions.md` → _Escape is swallowed…_). Клик после
  отпускания подавляется, нативный `dragstart` (ссылки) — тоже. `prefers-reduced-motion` убирает
  наклон «призрака»; автоскролл — по `toAutoscrollStep`.
- **Перенесённая карточка встаёт первой** в новой колонке (клиент не знает порядка сортировки) и
  остаётся там до следующей загрузки доски; ответ сервера заменяет её на месте. Одна карточка —
  один перенос за раз. Перенос закрепляет текущую вкладку телефона: вкладка по умолчанию — первая
  непустая, и опустевшая колонка иначе сменилась бы другой.
- **Отказ — баннер `role="alert"`** «Couldn’t move #12: …» (он и есть объявление), а `aria-live`
  в подвале доски говорит «Moving #12 — …» и «Moved #12 to Won»; на мобильном подвал визуально
  скрыт, но объявления слышны. Баннер живёт до следующего переноса.
- **`+` колонки и «Move to…» требуют записываемого поля группировки** (не в `readOnlyFieldIds`):
  иначе форма создания не содержит поля и запись упала бы в «No». На «No» при `required` нет ни `+`,
  ни цели переноса. Меню `⋯` есть всегда (Open доступен каждому).
- `signInAsMember` вынесен в `test/e2e/setup/fixtures.ts` (второе вхождение).

---

## Шаг 6. Calendar — Month

### Сервер

- [x] `server/db/record-calendar.ts` — один statement над тем же `WHERE`:
  - окно: `dayExpr BETWEEN from AND to` (≤ 42 дня, проверка в схеме);
  - по дню: `count(*)` и первые `CALENDAR_DAY_PREVIEW` (3) записи через
    `row_number() OVER (PARTITION BY day ORDER BY <время для DATETIME, иначе текущая сортировка>)`;
  - месяц: число записей в месяце (точно, ограничено окном);
  - «вне месяца» и «без даты» — два счётчика с капом `RECORD_COUNT_CAP + 1` (как пейджер, «1000+»).
- [x] `RecordService.listCalendar(…, dateField, from, to)` → `IRecordCalendar`
      `{ days: { date, count, records }[], monthCount, outsideCount, outsideCapped, undatedCount, undatedCapped, linkedRecords, referencedUsers, referencedFiles }`.
- [x] Роут `GET …/records/calendar?calendarField=&calendarFrom=&calendarTo=&<filters>`.
- [x] «Все записи дня» — существующий list-эндпоинт с range-фильтром на этот день; если фильтр
      пользователя уже стоит на этом поле — пересечение диапазонов (helper в `shared/utils/`).
      Пустое пересечение → пустой список без запроса.
- [x] Тесты: unit SQL; integration — DATETIME попадает в свой день, Created/Updated по UTC,
      окно > 42 дней → 400, OWN, капы счётчиков.

### Клиент

- [x] `calendarDate` в `useRecordListQuery` (парс/сериализация; вне `queryKey` таблицы, но в ключе
      календаря); стрелки и Today — `navigateTo` c `replace`.
- [x] **Сегодня — только на клиенте:** без `calendarDate` SSR рисует тулбар + скелетон, клиент
      берёт локальную дату и грузит сетку; подсветка «сегодня» вычисляется после mount
      (иначе hydration mismatch на границе суток/месяца при UTC-сервере).
- [x] `app/utils/calendar.ts`: сетка месяца (неделя с понедельника, 5–6 строк), окно `from/to`,
      заголовок `en-GB` — чистые функции, unit-тесты (високосный февраль, месяц с 1-го в понедельник,
      декабрь→январь).
- [x] `app/stores/record-calendar.ts`: `days`, счётчики, `status`; `fetchCalendar`, `fetchDay`;
      очистка ссылочных сторов при смене таблицы; гонки — `createLatestRequest`.
- [x] `BaseMonthGrid` (kit): `<table>` с `<th>` дней недели, слоты ячейки, roving tabindex +
      стрелки/Home/End/PageUp/PageDown, `aria-current="date"`, `aria-selected` для выбранного дня.
      Специмен в `/ui-test` (десктопный и компактный вид).
- [x] `RecordsCalendarView`, десктоп: тулбар (‹ › Today, «September 2026», «N of M records dated
      here», «By», «Colour»); ячейка — до 3 чипов-ссылок на `?detail=` (цвет — `badgeColorFor`
      поля «Colour», иначе нейтральный) и `+N more` → диалог дня (`BaseModal`) со списком (`fetchDay`,
      пагинация «Show more»); нижняя строка — текст «Outside this month · N · M without a date».
- [x] Мобильный (`below-compact`): та же сетка в компактном виде — день-кнопка 44px, до 3 точек;
      под ней список выбранного дня (строки ≥44px, ссылки на `?detail=`), «No records on this day»;
      выбранный день — локальное состояние, по умолчанию сегодня/`calendarDate`.
- [x] Поле Created/Updated: чипы без какой-либо правки даты (её и так нет).
- [x] Тесты: nuxt-spec стора, `BaseMonthGrid` (клавиатура), вид (переход месяцев, `+N more`);
      e2e: навигация по месяцам, открытие записи из чипа, мобильный список дня, axe и target size.
- [x] `architecture.md` §11: строки чек-листа для календаря.

---

Решения, принятые по ходу шага 6:

- **Слот `calendar` стал объектом `ICalendarRules { canDate, toDayRange }`** вместо предиката:
  диапазон «одного дня» для фильтра списка (DATE — `{d, d}`, DATETIME — `d T00:00…T23:59`) знает
  модуль типа, без `switch` по типу в `buildCalendarDayFilters`.
- **Порядок внутри дня — по самому полю даты (asc) и тай-брейку**, а не по текущей сортировке URL:
  иначе три чипа и список дня (list-эндпоинт с `sort=<поле>&dir=asc`) расходились бы. Для DATETIME
  это и есть «по времени».
- **Месяц окна — месяц его среднего дня** (`toWindowMonth`); `monthCount` — месяц ∩ окно.
  Пустая строка в поле даты считается «без даты».
- **Сетка бывает и из 4 строк** (февраль, начинающийся в понедельник невисокосного года), не только
  5–6.
- **Значение «None» в селекте Colour — `'-'`** (`NO_COLOUR_KEY`): `''` `BaseSelect` читает как «не
  выбрано», а `-` не проходит шаблон ключа поля.
- **Строки списка дня** (`RecordCalendarRow`) показывают значение Colour бейджем, без точки слева.
- **Список дня:** на телефоне начинается с трёх записей превью и дочитывает по «Show N more»; на
  десктопе диалог по `+N more` сразу читает страницу 1. Enter на дне десктопной сетки тоже открывает
  диалог (если в дне есть записи сверх превью — с чтением). После «Show more» фокус — на первую новую
  строку; строка закрывает диалог и открывает `?detail=`.
- **`RecordsViewFrame` получил слот `leading`** и обёртку тулбара: навигация месяца слева, селекты
  «Dated by» / «Colour» справа; ниже compact селекты — отдельной строкой пополам.
- **DRY с доской:** `toShownFields` / `findTitleField` вынесены в `app/utils/column-layout.ts`,
  `toCappedCount` — в `RecordService` (пейджер и календарь).
- **`calendarDate` переживает смену фильтров, поиска, сортировки и страницы** (`buildQuery` его
  сохраняет), но не входит в `queryKey` таблицы — месяц перечитывает только календарь.

---

## Шаг 7. Документация и финал

- [ ] `docs/architecture.md`: эндпоинты board/calendar/view-settings, слоты `calendar`/`board`/
      `dayExpr`, модель `TableViewSettings` (§9), стор-контракты (§10).
- [ ] `docs/decisions.md`: «Режим таблицы — личная строка, не URL»; «`calendarDate` — camelCase,
      поэтому не reserved-коллизия»; «Доска — один проход с оконной функцией, не LATERAL на колонку»;
      «Drag только для мыши, альтернатива — Move to»; обновить запись о неделимой странице.
- [ ] `docs/limitations.md` (Accepted):
  - доска читает все подходящие строки (`O(rows)`), как футер;
  - «Load more» по offset: после переносов возможны пропуски (дубли убираются);
  - drag на touch недоступен — только «Move to…»;
  - нет ручного порядка карточек внутри колонки;
  - календарь — только Month;
  - настройки режима из двух вкладок — побеждает последняя запись;
  - пересмотреть «A date field uses the browser's own picker»: `BaseMonthGrid` теперь есть.
- [ ] Definition of done целиком: format, eslint, build, test, ручной проход клавиатурой,
      проверка в `dev` (десктоп и мобильный), `test:e2e`, reviewer.
- [ ] Удалить этот файл.

---

## Подводные камни (чек-лист для ревью каждого шага)

- [ ] Часовой пояс: «сегодня» только на клиенте; DATETIME — день из первых 10 символов, без пересчёта.
- [ ] Ключ поля переиспользуется после удаления — пригодность проверяется при каждом чтении настроек.
- [ ] Поле режима сменило тип / точность / стало multi / скрыто ролью — состояние «Choose a field».
- [ ] `required` поле группировки — «No» не цель переноса.
- [ ] Поле только для чтения или scope `OWN` — ни drag, ни «Move to».
- [ ] Фильтр по полю группировки скрывает колонки — карточка не «исчезает» после переноса.
- [ ] Осиротевшие значения SELECT попадают в «No {field}».
- [ ] Никаких запросов в циклах: связи/пользователи/файлы карточек — батчем.
- [ ] Размеры целей: чипы ≥24px, кнопки ≥36px; новых исключений в target-size гейт не добавлять.
- [ ] Escape: поповеры перехватывают его только пока открыты.
- [ ] Ключи `useAsyncData` страницы не пересекаются с layout.
