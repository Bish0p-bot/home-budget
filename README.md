# Домашний бюджет

Двухстраничное веб-приложение для учёта расходов.

## Стек
Node.js (Express), HTML, Tailwind CSS 4, Firebase Authentication, Cloud Firestore.

## Возможности
- Регистрация и вход по email и паролю
- Роли `user` и `admin` (admin назначается вручную в консоли Firebase)
- Добавление, изменение, удаление и поиск расходов

## Настройка Firebase
1. Включить Authentication → Email/Password.
2. Создать Cloud Firestore.
3. Вставить конфиг в `public/js/firebase-config.js`.
4. Опубликовать правила из `firestore.rules`.

## Запуск
    npm install
    npm start

Приложение: http://localhost:3000
