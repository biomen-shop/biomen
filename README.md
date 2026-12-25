# BIOMEN

Учёт продаж: товары, магазины, сотрудники, деньги, закупка. Работает на Firebase.

- `index.html`: само приложение
- `src/backend.js`: вход и работа с базой, собирается в `backend.js` командой `npm install && npm run build`
- `firestore.rules`: правила защиты, вставляются в Firebase, Firestore, Rules
- `config.js`: адрес проекта Firebase, это не пароль
- `sw.js`: работа без интернета
