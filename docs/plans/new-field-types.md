# План: новые типы полей и опции

Рабочий документ на время реализации. Отмечаем `[x]` по мере выполнения, `[~]` — пункт перенесён в указанную фазу. Когда всё закрыто, файл
удаляется: правила и решения к тому моменту живут в `CLAUDE.md` и `docs/*` (§12).

---

## 0. Что делаем

### Новые типы (13)

| Тип (`FieldType`) | Подпись в UI | Суть                                               |
| ----------------- | ------------ | -------------------------------------------------- |
| `EMAIL`           | Email        | строка-адрес, ячейка `mailto:`                     |
| `PHONE`           | Phone        | строка-номер, ячейка `tel:`                        |
| `URL`             | URL          | http(s)-ссылка, ячейка показывает домен            |
| `RATING`          | Rating       | целое 1…N, звёзды; N — опция                       |
| `DURATION`        | Duration     | секунды, отображение `2h 30m`                      |
| `DATETIME`        | Date & time  | дата + время без часового пояса (Q3)               |
| `TIME`            | Time         | время суток `HH:mm`                                |
| `MEMBER`          | Member       | участник workspace, можно несколько (`multiple`)   |
| `AUTHOR`          | Author       | только чтение: кто создал / кто последним изменил  |
| `JSON`            | JSON         | произвольная JSON-структура, хранится строкой (Q4) |
| `BARCODE`         | Barcode      | строка + отрисовка QR / штрихкода; формат — опция  |
| `FILE`            | File         | вложения любого формата, можно несколько           |
| `IMAGE`           | Image        | только изображения, миниатюры, можно несколько     |

Подписи и члены enum — закрытый словарь (`CLAUDE.md` §6): утверждаются один раз, до миграции.

### Новые опции существующих типов (4)

| Тип       | Опция         | Значения                                                                   |
| --------- | ------------- | -------------------------------------------------------------------------- |
| `TEXT`    | многострочный | `multiline: boolean`                                                       |
| `NUMBER`  | формат        | `numberFormat: 'plain' \| 'currency' \| 'percent'`, `currency: <ISO 4217>` |
| `DATE`    | точность      | `datePrecision: 'day' \| 'month' \| 'year'`                                |
| `BOOLEAN` | три состояния | `canBeUnset: boolean`                                                      |

Имена ключей опций — тоже закрытый словарь (JSON body keys). Финальные имена фиксируются в фазе 1,
до первого сохранённого поля; булевы — по §6 (вопрос в имени), кроме тех, что зеркалят уже
существующие атрибуты (`multiple` → `multiline`).

---

## 1. Как устроено сейчас (то, на что опирается план)

- **Три слайса на тип** (`CLAUDE.md` §9, `architecture.md` §3): `shared/field-types/<type>.ts`
  (`IFieldTypeModule`: `label`, `canBeMultiValue`, `filter`, `value`), `server/db/field-types/<type>.ts`
  (`IFieldSqlModule`: `sql` + `multi`), `app/field-types/<type>/index.ts` (`IAppFieldType`: `input`,
  `multiInput`, `filter`, `multiFilter`, `cell`, `summary`, `multiSummary`, `icon`, `align`,
  `configSummary`) + одна ячейка. Три `registry.ts` — единственные места, перечисляющие типы, все
  карты — тотальные `Record<TFieldType, …>`.
- **Значения** лежат в `Record.data` (JSONB) под `Field.key`. `TRecordValue = string | number |
boolean | null | string[]`. Мульти-значение — JSON-массив строк (`listBase`), кардинальность через
  `options.multiple` и `isMultiValue(field)`.
- **Валидация записи** — `buildRecordSchema(fields)` из `VALUE_SCHEMA_BY_TYPE[type]` (`base`,
  `listBase`, `blank`, `fromQuery`). `blank` сейчас константа на тип (BOOLEAN — `false`, остальные
  `null`); required проверяется только там, где `blank === null`.
- **Фильтры** — без операторов; форма (`scalar` / `list` / `range`) объявлена в модуле типа,
  `filterShapeFor` её разрешает, мульти-поле всегда `list`. Параметры URL: `key`, `key_from/_to`.
- **SQL** — `server/db/record-sql.ts`, по типу: `expr(key)`, `sortExpr`, `sortJoin`, `filter`,
  `searchPredicate`, `filterIndex`/`sortIndex`. Поиск — триграммный префильтр
  `record_search_text(data, number)` + точные предикаты типов.
- **Опции поля** — `Field.options` (JSON). На входе плоские ключи `fieldInputSchema` (`choices`,
  `targetTableId`, `labelFieldKey`, `multiple`) с `superRefine`-ветками по типу; на выходе
  `storedFieldOptionsSchema` → `IFieldOptions`; запись — `FieldService.buildOptions` (if по типу);
  ограничения изменения (цель связи, одностороннее `multiple`) зашиты в `FieldService.updateField`.
- **Форма поля** — `FieldFormModal.vue`: ветки `form.type === 'SELECT'` / `'RELATION'` в шаблоне.
- **Колонки записи** `Record #`, `Created at`, `Updated at` уже есть в каждой таблице
  (`buildQueryColumns`, `RECORD_COLUMN_SQL`, `RECORD_COLUMNS`) — фильтр и сортировка работают.
- **Авторство** (`createdById`/`updatedById`) есть в БД; список отдаёт только `createdById`, имена —
  только в чтении одной записи (`IRecordWithAuthors`).
- **Связанные сущности** в ответе списка: `IRecordPage.linkedRecords` (RELATION) резолвится одним
  запросом на целевую таблицу после списка; на клиенте — `stores/relations.ts`.
- **Ограничения среды**: тело `/api/` ≤ 1 MiB (`server/middleware/body-limit.ts`); локаль `en-GB`
  и время в UTC захардкожены (`decisions.md` → _Locales and time zones are hard-coded_);
  загрузка файлов сейчас вне scope (`CLAUDE.md` §1) — по решению пользователя вводится.

---

## 2. Сквозные архитектурные решения

Каждый пункт — изменение контракта, которое делается **один раз** в фазе 0/6/7 и потом используется
всеми типами. Без них каждый новый тип добавлял бы `if (type === …)` в сервисы, схемы и форму, что
§9 запрещает («fix the abstraction»).

### A. Опции поля живут в модуле типа

Сейчас опции — плоский набор ключей с ветками по типу в трёх местах (`fieldInputSchema`,
`buildOptions`, `FieldFormModal`). С 8 новыми опциями это превратится в цепочку `if`.

- В `IFieldTypeModule` (shared) добавляется слот `options: IFieldOptionsRules | null`:
  - `input` — zod-shape ключей опций типа (с дефолтами) и его `refine` (то, что сейчас в
    `superRefine` для SELECT/RELATION);
  - `stored` — zod-shape тех же ключей при чтении из БД (вместо монолитного
    `storedFieldOptionsSchema`);
  - `toStored(input)` — что записать в `Field.options` (вместо `buildOptions`);
  - `findChangeError(stored, next)` → сообщение или `undefined` — что нельзя менять после
    создания (цель связи, понижение `ratingMax`, отключение `multiline`); сужение `multiple` —
    общая проверка в `findOptionChangeError`.
- `fieldInputSchema` собирается из реестра: общая часть (`name`, `type`, `required`, `indexed`,
  `multiple`) + `superRefine`, делегирующий в `options.input` модуля выбранного типа. **Ключи тела
  остаются плоскими и прежними** — API для SELECT/RELATION не меняется.
- `storedFieldOptionsSchema` = объединение `stored`-shape всех модулей (strip unknown, как сейчас).
  `IFieldOptions` расширяется новыми необязательными ключами.
- `FieldService.buildOptions` становится однострочным делегатом в реестр (метод остаётся — §6 его
  называет); проверки в `updateField` — вызовом `findOptionChangeError` (400).
- В app-слое — слот `configControls: IFieldConfigControl[]` (данные: `key`, `component` из `ui/`,
  `props(form)`, видимость) для простых опций (select / checkbox / number). `FieldFormModal`
  рендерит их циклом, без веток по типу. **Появляется в фазе 1** вместе с первой простой опцией
  (до неё у слота не было бы ни одного значения).
- Сложные редакторы, которым нужны данные извне формы (choices SELECT, цель и подпись RELATION),
  выносятся в компоненты своих папок: `select/SelectChoicesEditor.vue`,
  `relation/RelationTargetEditor.vue`, слот `configEditor: Component | null`. Это второе
  исключение рядом с `RelationFieldSelect` (`decisions.md` → _Inputs, filters and config summaries
  are data; only cells are components_) — запись в `decisions.md` обновляется.

### B. «Пустое» значение зависит от поля

`blank` становится функцией `blank(field)` (BOOLEAN c `canBeUnset` → `null`, иначе `false`).
Читатели: `buildValueSchema`, `blankValueFor`, проверка required (`blank(field) === null`).
Остальные типы возвращают константу.

### C. Флаги модуля вместо проверок типа

- `canLabelRecords` (shared-модуль, boolean) заменяет `field.type !== 'RELATION'` в
  `shared/utils/record-label.ts`. `false` для RELATION, MEMBER, AUTHOR, FILE, IMAGE,
  JSON, DURATION (подпись показывала бы сырые секунды).
- `isComputed` (shared, boolean): значение не хранится в `data`, а читается из колонки записи.
  Такие поля исключаются из `buildRecordSchema`, `editableFields`, `RecordForm` (показываются через
  `RecordFieldValue` как read-only), опция «Required» для них не предлагается и отклоняется схемой;
  в редакторе ролей для них доступны только Hidden/Read. Нужен для AUTHOR.
- `reference: 'record' | 'user' | 'file' | null` (shared): на что указывает хранимая строка.
  Управляет `notSearchable` по умолчанию, резолвом подписей в ответе и проверкой ссылок при записи.
  RELATION → `'record'`.
- `filter: IFilterValueRules | null` — тип может быть **не фильтруемым** (FILE, IMAGE в v1).
  `toFilterParamClaims` не выдаёт заявок, `toFilterableFields` его исключает, контрол не рисуется
  (нет «мёртвого контрола»). В app-слое `filter` становится `IFieldControl | null`.

### D. `expr` получает поле, а не ключ

`IFieldSqlRules.expr: (field: IField) => Prisma.Sql` вместо `(key)`. Нужен вычисляемым типам
(AUTHOR читает `"createdById"` или `"updatedById"` по опции). Существующие модули меняются
механически (`(field) => jsonText(field.key)`); **текст SQL должен остаться побайтно тем же** — иначе
`INDEX_SHAPE` придётся поднять (`architecture.md` §9). Проверяется существующими
`record-sql.spec.ts` и `field-indexes.spec.ts`.

### E. Пользователи в ответе (MEMBER, AUTHOR)

- `IRecordPage.referencedUsers` и `IRecordDetail.referencedUsers`: `Record<userId, IUserRef>`
  (`id`, `name` — авторство уже так ограничено, §5). Резолв одним `user.findMany({ where: { id: {
in } }, select: userRefSelect })` после списка, по значениям видимых полей с `reference: 'user'`,
  по авторским колонкам видимых AUTHOR-полей и по значениям фильтров (чип фильтра с именем, как у
  `linkedRecords`). Без запросов в цикле.
- `recordSelect` и `listPageRows` добавляют `updatedById`; `IRecord.updatedById`.
- Выбор участника: `GET …/tables/:t/fields/:fieldId/members?q=` (`defineFieldsHandler('READ')`):
  текущие участники workspace, только `{ id, name }`, поиск по имени, лимит как у
  `RELATION_OPTIONS_LIMIT`. Поле должно быть видимо вызывающему и иметь `reference: 'user'`.
  Существующий `GET …/members` не подходит: он для управления участниками и отдаёт роли и email.
- Запись: `MemberService.assertMemberReferences(fields, data, workspaceId, readStored)` — **новая**
  ссылка обязана быть текущим участником workspace; уже сохранённая (участник ушёл) остаётся, по
  аналогии с `assertRelationTargets`.
- Клиент: `MemberFieldSelect.vue` в `app/field-types/member/` (компонент-исключение, как
  `RelationFieldSelect`: кандидаты приходят с сервера) — форма и фильтр; ячейка `MemberFieldCell`
  на `BaseAvatar` + имя; неизвестный id → «Unknown user». `referencedUsers` хранится в records-сторе
  (список) и в `useRecordDetail` (диалог).
- URL фильтра несёт id пользователя (у пользователя нет публичного номера).

### F. Файлы (FILE, IMAGE)

- **Модель** `FileAsset { id, tableId?, fieldId?, name, mimeType, size, storageKey, createdById?,
createdAt }`, `tableId`/`fieldId` — `onDelete: SetNull` (не Cascade): удаление таблицы, поля или
  workspace оставляет строку-сироту, которую подбирает уборщик вместе с файлом на диске.
  `@@index([tableId, fieldId])`.
- **Хранилище**: `server/utils/file-storage.ts` — интерфейс `put / openRead / remove` с одним
  драйвером «локальный диск», каталог из `runtimeConfig.fileStorageDir`
  (`NUXT_FILE_STORAGE_DIR`, по умолчанию `./storage/files`, в `.gitignore`). Ключ — случайный, имя
  пользователя в путь не попадает. S3/MinIO — позже, тем же интерфейсом (YAGNI).
- **Загрузка**: `POST …/tables/:t/fields/:fieldId/files`, multipart, **один файл на запрос**.
  Право: запись в таблицу (create или update) + поле редактируемо вызывающим + `reference: 'file'`.
  Лимиты `FILE_MAX_BYTES` (10 MiB) и `IMAGE_MAX_BYTES` (5 MiB) в `shared/constants`;
  `body-limit.ts` пропускает этот путь со своим лимитом (411 без длины, 413 сверх лимита — до
  чтения тела). Тип IMAGE определяется по сигнатуре файла (PNG, JPEG, GIF, WebP), не по
  `Content-Type` клиента; **SVG запрещён** (XSS). Ответ — `IFileRef { id, name, size, mimeType }`.
- **Привязка к записи**: в `data` лежит id `FileAsset` (строка, мульти — массив, как у RELATION).
  `FileService.assertFileReferences` при записи: новый id должен быть файлом этой таблицы и этого
  поля, загруженным **самим вызывающим**; уже сохранённые остаются. Чужой файл по id не привязать.
- **Скачивание**: `GET …/tables/:t/files/:fileId` — чтение таблицы, поле видимо, и файл либо
  упомянут в записи в пределах read scope вызывающего (`EXISTS` по `data` с
  `buildRecordScopeWhere`), либо не привязан и загружен им самим. Заголовки: `X-Content-Type-Options:
nosniff`, `Content-Disposition: attachment` для FILE (имя по RFC 5987), `inline` только для
  проверенных изображений, `Cache-Control: private`.
- **Уборщик** `FileService.reapFiles()`: удаляет файл с диска, затем строку, если `tableId` или
  `fieldId` пуст, либо файлу больше `FILE_PENDING_TTL` (24 ч) и ни одна запись его таблицы не
  ссылается на него под ключом его поля. Один SQL-запрос, без циклов по записям. Запуск: плагин
  Nitro при старте + интервал (раз в час). Ошибка удаления с диска — в error log, строка остаётся
  для повтора. Так удаление записи, поля, таблицы и замена файла в форме не требуют отдельной логики.
- **Подписи в ответе**: `IRecordPage.referencedFiles` / `IRecordDetail.referencedFiles`
  (`Record<fileId, IFileRef>`), резолв одним запросом после списка.
- **Ввод**: `FileFieldInput.vue` в `app/field-types/file/` (компонент-исключение) — для обоих типов,
  отличаются `accept` и вид списка. Кнопка «Add files» / «Add images» + зона перетаскивания, список
  прикреплённых с удалением, статус загрузки **на пачку под полем** (так в дизайн-концепте),
  без побайтового прогресса (`fetch` его не даёт; XHR — YAGNI). Загрузка через `useApi()` с
  `FormData`.
- **Ячейки**: FILE — иконка + имя (ссылка на скачивание); IMAGE — миниатюра (`<img loading="lazy">`
  по URL скачивания, CSS-масштаб; генерации превью нет — `sharp` YAGNI, ограничение в
  `limitations.md`), в диалоге крупнее, по клику — открыть оригинал.
- **Фильтр** — нет в v1 (`filter: null`), **сортировка** — по имени первого файла через `sortJoin`
  (как подпись у RELATION), **поиск** — нет (хранится id).
- `CLAUDE.md` §1: «file uploads» убирается из out-of-scope с уточнением «только как поля FILE/IMAGE».

### G. Новые компоненты кита (`app/components/ui/`, каждый — со specimen в `/ui-test`)

- `BaseTextarea` — многострочный TEXT и JSON (те же `label`/`error`/`hint`, что `BaseInput`,
  `form-control` фокус, авто-высота с ограничением).
- `BaseRating` — radio-группа звёзд: стрелки меняют значение, Delete/Backspace очищает, каждая звезда
  — цель 36×36 (редактирует значение → домашний минимум, §8), режим только для чтения для ячейки.
- `BaseFileDrop` — кнопка выбора + зона перетаскивания, отдаёт `File[]`, ничего не знает о сервере.
- `BaseInput` / `BaseRange`: новые `type` — `tel`, `url`, `time`, `month`, `datetime-local`.

---

## 3. Принятые решения (Q1–Q7)

- **Q1. TIMESTAMP не делаем.** `Created at` и `Updated at` уже есть в каждой таблице с фильтром и
  сортировкой; тип дал бы только своё имя и место среди полей.
- **Q2. AUTHOR — тип поля** с опцией `authorSource`, а не встроенные колонки `Created by` /
  `Updated by`. Добавляет пользователь, когда нужно.
- **Q3. DATETIME — «настенное» время без зоны**, строка `YYYY-MM-DDTHH:mm`, как DATE хранит дату:
  одинаково у всех, без расхождений гидрации, сортировка и диапазон — сравнение строк. Решение
  _Locales and time zones are hard-coded_ не меняется. Ограничение — в `limitations.md`.
- **Q4. JSON хранится строкой**, `TRecordValue` не расширяется (`decisions.md` → _One value
  union…_): валидируется `JSON.parse`, ищется и фильтруется как текст, показывается
  отформатированной. Запросов по путям JSON в v1 нет.
- **Q5. BARCODE рисует `bwip-js`**, загружается динамически только в ячейке/диалоге. Форматы v1:
  `qr`, `code128`, `ean13`.
- **Q6. Телефон без libphonenumber:** хранится как введён (trim), проверяется мягким шаблоном (`+`,
  цифры, пробелы, `()-.`, 5–20 цифр), в `tel:` — только цифры и `+`.
- **Q7. Фильтр BOOLEAN с тремя состояниями — только Yes/No** в v1; «Not set» — в `limitations.md`.

---

## 4. Спецификация по типам и опциям

Обозначения: **хр.** — что лежит в `data`; **ф.** — форма фильтра; **инд.** — `filterIndex` /
`sortIndex`; **multi** — `canBeMultiValue`.

### 4.1 Опции существующих типов

**TEXT · `multiline`**

- хр. строка; лимит `TEXT_MAX_LENGTH` (1000) → `TEXT_LONG_MAX_LENGTH` (10 000) при `multiline`
  (`base(field)` читает опцию).
- Ввод: `BaseTextarea` при `multiline`, иначе `BaseInput`. Ячейка: одна строка с многоточием
  (переводы строк схлопываются), в диалоге `white-space: pre-wrap`.
- Изменение: включить можно, выключить нельзя (`findChangeError`) — иначе сохранённые длинные тексты
  перестанут проходить схему. SQL, фильтр, поиск — без изменений.
- `configSummary`: «Multiple lines».

**NUMBER · `numberFormat` + `currency`**

- хр. число как есть (процент: `15` значит 15%, не `0.15` — ввод и фильтр без пересчёта).
- `currency` — из закрытого списка `CURRENCY_CODES` в `shared/constants/field.ts` (USD, EUR, GBP,
  RUB, CNY, JPY, KZT, UAH, BYN, CHF, TRY, INR…), обязателен при `currency`-формате.
- Отображение: `formatNumber` расширяется до `formatNumberValue(value, field)` в `app/utils/format.ts`
  (`Intl.NumberFormat('en-GB', { style: 'currency', currency })`, процент — число + `%`); им же
  пользуются ячейка и сводка фильтра. Ввод: `BaseInput` с префиксом/суффиксом-подсказкой.
- Меняется свободно (только отображение). SQL без изменений. `configSummary`: «Currency · EUR»,
  «Percent».

**DATE · `datePrecision`**

- хр. всегда полная дата, нормализованная к началу периода (`2024-03-01`, `2024-01-01`), поэтому
  SQL, индексы, сортировка и диапазон фильтра не меняются (верхняя граница — тоже начало периода).
- Схема: `z.iso.date()` + для `month` день `01`, для `year` — `01-01`. Адаптер `fromControl`
  переводит `2024-03` → `2024-03-01`, `2024` → `2024-01-01`.
- Ввод/фильтр: `day` — `type="date"`; `month` — `type="month"` (Firefox/Safari показывают текстовое
  поле с плейсхолдером `YYYY-MM`, адаптер это принимает — ограничение в `limitations.md`); `year` —
  числовое поле. Ячейка: `Mar 2024`, `2024`.
- Меняется свободно; при огрублении день скрывается при показе, данные целы, следующая правка
  нормализует. `configSummary`: «Month precision».

**BOOLEAN · `canBeUnset`**

- `blank(field)` → `null` (см. 2.B); required означает «выберите Yes или No».
- Ввод: `BaseSegmented` Yes / No / Not set вместо `BaseCheckbox`. Ячейка: `Yes`, `No`, пусто.
- Фильтр: Yes/No (Q7). SQL без изменений (`matchesExactly` по `jsonCast`).
- Меняется свободно: при выключении `null` читается как No (как сегодня читается отсутствующий
  ключ). `configSummary`: «Three states».

### 4.2 Текстовые

**EMAIL**

- хр. строка ≤ 254, `z.email()`; адаптер приводит к нижнему регистру и обрезает пробелы.
- SQL — как TEXT (переиспользовать правила TEXT, не копировать): `matchesPartially`, поиск
  `matchesText`, инд. `trigram`/`btree`. ф. `scalar` «contains».
- Ввод `BaseInput type="email"`. Ячейка: `<a href="mailto:…">` с `g-text-link`. multi — нет.
  `canLabelRecords` — да. Иконка `mail-outline-rounded`.

**PHONE**

- хр. строка как введена, мягкий шаблон (Q6). SQL — как TEXT. ф. `scalar`.
- Ввод `BaseInput type="tel"` (`inputmode="tel"`). Ячейка: `tel:` с цифрами и `+`, текст — как
  введён, моно-шрифт не нужен (вводит человек). multi — нет. Иконка `call-outline-rounded`.

**URL**

- хр. строка ≤ 2048. Схема принимает **только `http:` и `https:`** (инвариант безопасности: никаких
  `javascript:` в `href`). Адаптер `fromControl` дописывает `https://`, если схемы нет (схема только
  судит, `decisions.md` → _Multi is a lifting…_).
- SQL — как TEXT. ф. `scalar`. Ячейка: домен + путь с многоточием, `target="_blank"`
  `rel="noopener noreferrer nofollow"`, полный адрес — в `title`. Иконка `link-rounded`.

### 4.3 Числовые

**RATING · `ratingMax`**

- хр. целое `1…ratingMax`; `ratingMax` 3–10, по умолчанию 5; изменение — только вверх
  (`findChangeError`).
- SQL — как NUMBER (`jsonCast(number)`, `withinRange`, инд. `btree`); поиск — `notSearchable`
  (цифра совпадала бы с любым текстом).
- ф. `range` (BaseRange по числам, «3 or more»). Ввод — `BaseRating`. Ячейка — `BaseRating` только
  для чтения, `aria-label="4 of 5"`. `configSummary`: «Out of 5». Иконка `star-outline-rounded`.

**DURATION**

- хр. целое число секунд ≥ 0 (верхняя граница, напр. 10 000 часов).
- `parseDuration` / `formatDuration` в `app/utils/format.ts` (`2h 30m`, `2:30`, `90m`, `45s`; показ
  `2h 30m`, секунды — только если есть). Неразобранный ввод остаётся строкой, схема говорит «Enter a
  duration» (как NUMBER).
- SQL — как NUMBER; поиск — `notSearchable`. ф. `range`: `BaseRange` с текстовыми полями и
  адаптерами `toControl`/`fromControl` (в URL — секунды). Ячейка моно, выравнивание `end`.
  `canLabelRecords` — нет. Иконка `timer-outline-rounded`.

### 4.4 Дата и время

**DATETIME** (Q3)

- хр. `YYYY-MM-DDTHH:mm`, схема `z.iso.datetime({ local: true, precision: -1 })`.
- SQL — как DATE (`jsonText`, `withinRange`, поиск `matchesText`, инд. `btree`). ф. `range` через
  `BaseRange type="datetime-local"`. Ячейка: `formatDateTime` — `12 Mar 2024, 14:30`.
- Иконка `event-outline-rounded`. multi — нет.

**TIME**

- хр. `HH:mm`, `z.iso.time({ precision: -1 })`. SQL как DATE. ф. `range`, `BaseRange type="time"`.
- Ячейка: `14:30`. Иконка `schedule-outline-rounded`.

### 4.5 Люди

**MEMBER** (инфраструктура — 2.E)

- хр. id пользователя; `multiple` → массив. `reference: 'user'`, `canLabelRecords` — нет.
- SQL: `expr` `jsonText`, `filter` `matchesExactly`, multi — `containsAny` (как RELATION);
  `sortJoin` — производная таблица `(SELECT id AS member_id, name AS member_name FROM "User")` по
  образцу `targetLabelJoin` (с переименованными колонками — иначе неоднозначность), `sortIndex`
  `null`; поиск — `notSearchable`.
- ф. `scalar` (одиночное), `list` (мульти). Ввод и фильтр — `MemberFieldSelect`. Сводка: «is Anna
  Petrova». Ячейка — аватар + имя. Иконка `person-outline-rounded`.

**AUTHOR · `authorSource: 'createdBy' | 'updatedBy'`** (инфраструктура — 2.C `isComputed`, 2.D, 2.E)

- Не хранится. `expr(field)` → `"createdById"` / `"updatedById"`; `sortJoin` по имени
  пользователя; фильтр `matchesExactly` по id; поиск — нет. `filterIndex`: `btree` (для `createdById`
  уже есть составной индекс — проверить, нужен ли per-field), `sortIndex` `null`.
- app: `readComputedValue(record, field)` — новый необязательный слот, его читает `readCellValue`
  (после `RECORD_COLUMNS`). Ячейка = `MemberFieldCell`. Фильтр — `MemberFieldSelect`.
- Опция меняется свободно. `configSummary`: «Created by» / «Last edited by». Иконка
  `badge-outline-rounded`.

### 4.6 Структурированные

**JSON** (Q4)

- хр. строка ≤ 10 000, схема — `JSON.parse` успешен. Адаптер `fromControl` переформатирует
  (`JSON.stringify(parsed, null, 2)`); если не разбирается — оставляет как есть, схема сообщает
  ошибку.
- SQL как TEXT (contains, поиск, `trigram`). Ввод — `BaseTextarea` моно. Ячейка — одна строка моно
  (компактный вид), в диалоге `<pre>`. `canLabelRecords` — нет. Иконка `data-object-rounded`.

**BARCODE · `barcodeFormat: 'qr' | 'code128' | 'ean13'`**

- хр. строка; проверка по формату (`ean13` — 13 цифр с контрольной суммой, `code128` — печатный
  ASCII ≤ 80, `qr` — ≤ 500 символов). Смена формата — свободно, но значение, не подходящее новому
  формату, при следующей правке не пройдёт схему; поэтому смена формата запрещена после создания
  (`findChangeError`), кроме перехода в `qr`, который принимает всё.
- SQL как TEXT (contains, поиск). Ввод `BaseInput`. Ячейка в таблице — значение моно + иконка; в
  диалоге — SVG кода (`bwip-js`, динамический импорт, рендер на клиенте под `<ClientOnly>` с
  текстовым фолбэком). Иконка `qr-code-rounded`.

### 4.7 Файлы (инфраструктура — 2.F)

**FILE** — `reference: 'file'`, multi — да, `canLabelRecords` — нет, `filter: null`, сортировка по
имени первого файла, поиск — нет, `accept` любой, лимит `FILE_MAX_BYTES`. Иконка
`attach-file-rounded`.

**IMAGE** — как FILE, но только PNG / JPEG / GIF / WebP (проверка сигнатуры на сервере, `accept` на
клиенте), лимит `IMAGE_MAX_BYTES`, ячейка — миниатюры. Иконка `image-outline-rounded`.

---

## 5. Шаги реализации

Каждая фаза заканчивается зелёным `npm run verify` и `npm run build`; фазы с UI — ручным проходом с
клавиатуры и проверкой в запущенном приложении (`preview_start dev`). После каждой фазы — ревью
агентом `reviewer`; медленные наборы (integration, e2e) — в фоне агентом `verifier`. Коммиты — только
по просьбе пользователя.

### Шаблон «добавить тип» (повторяется в фазах 2–7)

1. Член `FieldType` в `prisma/schema.prisma` + миграция `--create-only` (`ALTER TYPE … ADD VALUE`,
   неразрушающая); `npx prisma generate`.
2. `shared/field-types/<type>.ts` — модуль (label, multi, filter, value, options, флаги C) + строка в
   `shared/field-types/registry.ts`; значение фильтра в `IFilterValueByType`.
3. `server/db/field-types/<type>.ts` — правила SQL + строка в `server/db/field-types/registry.ts`.
4. `app/field-types/<type>/index.ts` + ячейка `<Type>FieldCell.vue` + строка в
   `app/field-types/registry.ts`.
5. Фикстура в `test/fixtures.ts`.
6. Тесты: `shared/field-types/<type>.spec.ts` (схема значения и опций, `fromQuery`),
   `record-sql.spec.ts` (форма SQL), `record-sql.integration.spec.ts` — только для новой SQL-семантики,
   app-спеки `inputs` / `filters` / `summaries` / `config-summaries` / `cell-resolver` (nuxt).
7. Сид: поле в одном из датасетов `prisma/seed/dataset/*` с правдоподобными значениями.
8. e2e: тип покрыт сценарием «creates a record filling in each type» (`records-crud.spec.ts`).

### Фаза 0. Инфраструктура опций и флагов (без новых типов)

- [x] 0.1 Слот `options` в `IFieldTypeModule`: `input`, `stored`, `refine`, `toStored`,
      `findChangeError` (2.A).
- [x] 0.2 Перенести SELECT (`choices`, уникальность, ≥1) и RELATION (`targetTableId`,
      `labelFieldKey`, неизменяемая цель) в их модули; `multiple` и его одностороннее изменение —
      общая часть.
- [x] 0.3 `fieldInputSchema` и `storedFieldOptionsSchema` собираются из реестра; тело запроса и
      сохранённый JSON не меняются (проверить `shared/validation/field.spec.ts` без правок ожиданий).
- [x] 0.4 `FieldService.buildOptions` → делегат; `updateField` проверяет `findOptionChangeError`;
      `fields.spec.ts` / `fields.integration.spec.ts` зелёные.
- [~] 0.5 `blank(field)` (2.B) — **перенесено в 1.5**: до BOOLEAN `canBeUnset` у функции нет
  ни одного читателя, которому нужно поле.
- [x] 0.6 Флаги `canLabelRecords`, `reference` (2.C; `isComputed` — **перенесён в 6.7**, где у
      него появляются читатели); `canLabelRecords()` в `record-label.ts` читает флаг; проверки
      `field.type === 'RELATION'` в `server/services/relations.ts` (2 места),
      `server/utils/table-access.ts` (3 места) и сиде заменены хелпером `isRecordReference(field)`.
- [~] 0.7 **Перенесено в 7.10** (первый нефильтруемый тип — FILE): `filter: … | null` в shared и
  app; `toFilterParamClaims`, `toFilterableFields`, `RecordsFilterPanel` обрабатывают
  нефильтруемый тип; спеки на это.
- [~] 0.8 **Перенесено в 6.8** (первый читатель — AUTHOR): `expr(field)` (2.D); тексты SQL и
  индексов не меняются (спеки), `INDEX_SHAPE` не трогаем.
- [x] 0.9 App: слот `configEditor` (`configControls` — в фазе 1); вынести `SelectChoicesEditor.vue` и
      `RelationTargetEditor.vue`; `FieldFormModal` без веток по типу; его спека зелёная, поведение
      формы прежнее (ручная проверка: создать/изменить SELECT и RELATION).
- [x] 0.10 Обновить `CLAUDE.md` §9 (список слотов модуля), `architecture.md` §3, `decisions.md`
      (опции в модуле типа; второе компонентное исключение — редакторы конфигурации).

### Фаза 1. Опции существующих типов

- [x] 1.1 `BaseTextarea` в `ui/` + specimen `/ui-test` + спека.
- [x] 1.0 Слот `configControls` (2.A) + его рендер в `FieldFormModal`.
- [x] 1.2 TEXT `multiline` (4.1): схема, ввод, ячейка/диалог, `configControls`, `findChangeError`,
      тесты.
- [x] 1.3 NUMBER `numberFormat` / `currency`: `CURRENCY_CODES`, `formatNumberValue`, ячейка, сводка,
      ввод, тесты `format.spec.ts`.
- [x] 1.4 DATE `datePrecision`: нормализация, `BaseInput`/`BaseRange type="month"`, адаптеры, ячейка,
      тесты (включая диапазон по месяцу в `record-sql.integration.spec.ts`).
- [x] 1.5 BOOLEAN `canBeUnset`: `blank(field)` (2.B — `buildValueSchema`, `blankValueFor`, required), `BaseSegmented` во вводе, ячейка, тесты required.
- [x] 1.6 Сид: по одному полю с каждой опцией; e2e — создание поля с опцией и записи.
- [x] 1.7 `limitations.md`: `type="month"` в Firefox/Safari; фильтр «Not set» (Q7); сортировка TEXT
      по первым 255 символам.

Отступления фазы 1 от 4.1:

- Сортировка и её B-tree-индекс у **всех** TEXT — по `left(…, 255)`: строка B-tree ограничена
  ~2,7 КБ, и длинное значение роняло запись индексированного поля (раньше — на 1000 иероглифах).
  `INDEX_SHAPE` → v3.
- DATE: схема принимает любой день при любой точности (огрублённое поле хранит дни до правки),
  нормализует только адаптер ввода; верхняя граница фильтра — **конец** периода, а не начало.
- NUMBER: подсказка ввода — `hint` поля («In EUR»), без префикса/суффикса в `BaseInput`.

### Фаза 2. EMAIL, PHONE, URL

- [x] 2.1 `BaseInput`: типы `tel`, `url`.
- [x] 2.2 Общие SQL-правила текстового типа вынести (TEXT, EMAIL, PHONE, URL, позже JSON, BARCODE
      используют одни) — без копий.
- [x] 2.3 EMAIL по шаблону; ячейка `mailto:`.
- [x] 2.4 PHONE по шаблону; ячейка `tel:`.
- [x] 2.5 URL по шаблону; тест: `javascript:`, `data:`, `ftp:` отклоняются схемой; ячейка с `rel`.

Отступления фазы 2 от 4.2:

- Ввод ничего не переписывает во время набора: `fromControl`, меняющий значение (нижний регистр
  EMAIL, `https://` у URL), возвращался бы в поле под курсором. EMAIL хранится как введён (локальная
  часть по RFC 5321 чувствительна к регистру, фильтр — `ILIKE`); URL без схемы отклоняется с
  подсказкой (`limitations.md`).
- Ссылка в ячейке — новый `BaseValueLink` в ките (цель ≥ 24px, без исключения `g-text-link`);
  ячейка URL ставит `href` только для http(s), даже если в данных окажется иное.
- Общие части значения текстовых типов — `buildTextSchema`, `TEXT_FILTER_VALUE`, `textFromQuery`
  (shared), фильтр и сводка — `TEXT_FILTER`, `summariseContains` (app).

### Фаза 3. RATING, DURATION

- [x] 3.1 `BaseRating` в `ui/` + specimen + спека клавиатуры (стрелки, очистка, фокус).
- [x] 3.2 RATING (опция `ratingMax`, только вверх).
- [x] 3.3 `parseDuration` / `formatDuration` + `format.spec.ts`.
- [x] 3.4 DURATION (ввод, фильтр-диапазон с адаптерами, ячейка).

Отступления фазы 3 от 4.3:

- Текстовый контрол в фокусе не принимает модель снаружи до blur (`useDebouncedModel` →
  `editedIn`, запись в `decisions.md`): иначе `90`, вернувшись как `1h 30m`, переписывал бы поле
  под курсором. Каноническая форма показывается, когда фокус уходит.
- `parseDuration` / `formatDuration` — в своём `app/utils/duration.ts`; голое число — минуты
  (`90`, `2h 30`).
- `IFieldConfigControl` получил `toControl` / `fromControl`: `ratingMax` — число, `BaseSelect`
  говорит строками. Выбор предлагает только значения от сохранённого вверх.
- `configSummary` RATING — «out of 5» и при значении по умолчанию: шкала — суть поля.
- SQL: `MEASURE_SQL` (как NUMBER, без поиска) у RATING и DURATION; сводка диапазона чисел —
  общий `summariseAmountRange`.

### Фаза 4. DATETIME, TIME

- [x] 4.0 Q3 в доках: `decisions.md` (DATETIME без зоны) и `limitations.md`.
- [x] 4.1 `BaseInput` / `BaseRange`: `time`, `datetime-local`; `formatDateTime`, `formatTime`.
- [x] 4.2 DATETIME; integration: диапазон по минутам, сортировка.
- [x] 4.3 TIME.

Отступления фазы 4 от 4.4:

- `formatTime` не понадобился: TIME показывается как хранится (`14:30`). Есть `formatDateTime` и
  `formatDateTimeProse` (для сводки фильтра).
- Схема DATETIME дополнена шаблоном: `z.iso.datetime({ local: true })` принимает и `Z`.
- SQL — общий `DATE_SQL`; сводка «from / until / between» — общий `summariseMomentRange` (DATE
  оставил свою формулировку «on / in» для одного периода).

### Фаза 5. JSON, BARCODE

- [x] 5.1 JSON (Q4): схема, адаптер форматирования, `BaseTextarea` моно, ячейка/`<pre>`.
- [x] 5.2 Установить `bwip-js` (Q5); динамический импорт, не попадает в общий бандл.
- [x] 5.3 BARCODE: проверки форматов (+ контрольная сумма EAN-13) с тестами, ячейка, SVG в диалоге,
      `<ClientOnly>` с фолбэком, нет ошибок гидрации.

Отступления фазы 5 от 4.6:

- Ячейка узнаёт, где она нарисована, через новый проп `layout: 'row' | 'detail'` в
  `IFieldCellProps` (передаёт `RecordFieldValue`, диалог ставит `detail`) — так BARCODE рисует
  символ только в диалоге.
- JSON в диалоге — не `<pre>`: ячейка сама включает `pre-wrap` при `layout: 'detail'` (так же теперь
  и TEXT; правило `:deep(.text-cell)` в `RecordDetail` убрано). Хранится уже отформатированным,
  строка таблицы схлопывает пробелы; лимит считается по отформатированному тексту
  (`limitations.md`).
- Вместо `<ClientOnly>` — рисование в `onMounted`: SSR и первый рендер в браузере дают один и тот
  же пустой контейнер, значение текстом всегда рядом. SVG без текста (`includetext: false`), без
  `v-html` — разбирается `DOMParser`.
- Формат по умолчанию — `qr`; `configSummary` всегда называет формат. Сохранённый QR больше не
  показывает переключатель формата (менять некуда).
- `isVisible` у `IFieldConfigControl` получает весь контекст (`form` и `field`).

### Фаза 6. Пользователи: MEMBER, AUTHOR

- [x] 6.1 `updatedById` в `recordSelect`, `listPageRows`, `IRecord`.
- [x] 6.2 `referencedUsers` в `IRecordPage` / `IRecordDetail`; резолв в `MemberService` одним запросом
      (значения, авторские колонки, фильтры); спека проверяет количество запросов.
- [x] 6.3 Маршрут `…/fields/:fieldId/members` + схема `q` + `app/api/` + тип ответа в
      `shared/types/api.ts`; спеки доступа (чужое/скрытое поле → 404).
- [x] 6.4 `MemberService.assertMemberReferences` в `createRecord` / `updateRecord`; integration:
      не-участник → 400, ушедший участник в сохранённой записи остаётся.
- [x] 6.5 Клиент: `referencedUsers` в сторах, `MemberFieldSelect`, `MemberFieldCell`.
- [x] 6.6 MEMBER по шаблону (SQL `sortJoin` по имени — integration-тест сортировки).
- [x] 6.7 Вычисляемые поля: флаг `isComputed` (2.C) в `buildRecordSchema`, `editableFields`, `RecordForm`,
      `FieldFormModal` (нет Required), редакторе ролей (только Hidden/Read); слот
      `readComputedValue`.
- [x] 6.8 `expr(field)` (2.D, бывший 0.8); AUTHOR по шаблону; integration: фильтр и сортировка по автору, OWN-scope не обходится.

Отступления фазы 6 от 2.C–2.E и 4.5:

- Вместо флага `isComputed` — слот `computed: (record, field) => value | null`: где лежит значение.
  `isComputedField` и `readFieldValue` (shared) — единственные читатели; их зовут и сервер (резолв
  имён), и `readCellValue`. Отдельного слота `readComputedValue` в app-слое нет.
- У AUTHOR `reference: 'user'`, как у MEMBER: резолв имён, маршрут выбора и фильтр — общие.
- `editableFields` (сервер) исключает вычисляемые поля; `resolveFieldAccess` не тронут — алгебра
  ролей прежняя, редактор ролей лишь не предлагает «Editable» и показывает его как «Read only».
- Фильтр с id не участника не резолвит имя (иначе по id читалось бы имя любого аккаунта).
- `relationOptionsQuerySchema` переименован в `optionSearchQuerySchema` (общий для двух пикеров);
  кэш вариантов вынесен в `useFieldOptionCache`, запросы — в `useFieldOptionsApi`.
- `IRecordActor` получил `workspaceId`.

### Фаза 7. Файлы: FILE, IMAGE

- [x] 7.1 Модель `FileAsset` + миграция; `runtimeConfig.fileStorageDir`, `.env.example`, README,
      `.gitignore`.
- [x] 7.2 `server/utils/file-storage.ts` (локальный диск) + спека на временном каталоге в
      integration (unit без файловой системы, §10).
- [x] 7.3 `body-limit.ts`: исключение для маршрута загрузки со своим лимитом; e2e/integration: 413
      сверх лимита, 411 без длины.
- [x] 7.4 Загрузка: маршрут, проверки прав, сигнатуры изображений, отказ SVG; `IFileRef`.
- [x] 7.5 Скачивание: маршрут, проверка read scope и видимости поля, заголовки; integration: чужой
      файл → 404, файл скрытого поля → 404, OWN-scope.
- [x] 7.6 `FileService.assertFileReferences` при записи; чужой несвязанный файл не привязать.
- [x] 7.7 `referencedFiles` в ответах списка и записи, резолв одним запросом.
- [x] 7.8 Уборщик `reapFiles` + плагин Nitro (старт + интервал); integration: удалённая запись,
      поле, таблица, просроченный непривязанный файл — убираются, привязанный — нет.
- [x] 7.9 `BaseFileDrop` в `ui/` + specimen; `FileFieldInput` (статус пачки под полем, удаление с
      клавиатуры, фокус после удаления).
- [x] 7.10 `filter: null` (2.C, бывший 0.7); FILE по шаблону (ячейка — ссылка на скачивание).
- [x] 7.11 IMAGE по шаблону (миниатюры, просмотр оригинала).
- [x] 7.12 `CLAUDE.md` §1 (scope), `architecture.md` (раздел о файлах: модель, доступ, уборщик),
      `decisions.md` (SetNull + уборщик вместо каскада; один файл на запрос; без превью),
      `limitations.md` (нет квот на workspace, нет превью, нет фильтра и поиска по файлам,
      локальный диск — один процесс/сервер).

Отступления фазы 7 от 2.F и 4.7:

- Слот модуля `upload: { maxBytes, isImageOnly } | null` — лимит и «только изображения» живут в
  модуле типа, а не в проверке типа поля.
- Загрузка — новая фабрика `defineRecordUploadHandler` (create или update); поле должно быть
  среди `editableFields`.
- Middleware пропускает путь загрузки со своим потолком (`FILE_MAX_BYTES` + конверт multipart) и
  требует длину; маршрут затем сверяет длину с лимитом поля и байты после чтения.
- `FileFieldInput` — общий для FILE и IMAGE (у IMAGE — `accept` и меньший лимит); список
  прикреплённых — имена, миниатюр в форме нет.
- Ячейка IMAGE — `<img>` по адресу скачивания (CSS-масштаб), в диалоге крупнее, ссылка открывает
  оригинал в новой вкладке.
- Миграции: значения enum отдельно (`…_file_field_types`), таблица отдельно (`…_file_assets`).
- В сиде поля Manuals (FILE, multi) и Photo (IMAGE) без значений: файлы на диске сид не создаёт.

### Фаза 8. Завершение

- [ ] 8.1 Сид: каждая таблица демо-набора использует новые типы там, где это естественно.
- [ ] 8.2 e2e: CRUD по каждому типу; создание поля с каждой опцией; загрузка и скачивание файла;
      выбор участника; axe на формах поля и записи с новыми контролами; размер целей.
- [ ] 8.3 `architecture.md` §11 (чеклист браузерной регрессии) — новые пункты.
- [ ] 8.4 Полный definition of done (`CLAUDE.md` §2): format, eslint, build, test, e2e, ручная
      проверка в приложении, `limitations.md`, документация.
- [ ] 8.5 Удалить этот файл.

---

## 6. Риски и на что смотреть

- **Байт-в-байт SQL** при рефакторинге `expr` (фаза 0.8): иначе существующие индексы молча
  перестанут использоваться.
- **`ALTER TYPE … ADD VALUE`** нельзя использовать в той же транзакции, где добавлен; в миграции
  только добавление.
- **Безопасность ссылок**: URL-ячейка — только http(s); файлы — `attachment` по умолчанию, SVG
  запрещён, `nosniff`; скачивание проверяет read scope, а не только членство.
- **Гидрация**: форматирование дат/чисел только через `en-GB` и без зоны браузера; штрихкод —
  `<ClientOnly>`.
- **Запросы в цикле**: резолв пользователей и файлов — по одному запросу на вид сущности.
- **Права на вычисляемые поля**: роль не может «редактировать» AUTHOR — UI ролей и сервер должны
  это отражать.
