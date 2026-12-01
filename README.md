# Получение данных от веб-службы ЦБ РФ

Итоговая работа по дисциплине **Node.js**.

Написаны два SOAP-клиента и один SOAP-сервер:

```
SOAP-клиент (пользователь)  <-->  SOAP-сервер / SOAP-клиент (прокси)  <-->  SOAP-сервер ЦБ РФ
        client/client.js              proxy/server.js + cbrClient.js        DailyInfoWebServ
```

- **SOAP-клиент №1** (`client/client.js`) — обращается к нашему прокси и печатает JSON.
- **SOAP-сервер** (`proxy/server.js`) — принимает вызовы `getValutes` и `getValute`.
- **SOAP-клиент №2** (`proxy/cbrClient.js`) — из прокси ходит в веб-службу ЦБ РФ
  (`https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL`).

## Структура проекта

```
node-cbr/
├── client/
│   └── client.js       — SOAP-клиент пользователя (командная строка)
├── proxy/
│   ├── server.js       — SOAP-сервер прокси (Express + soap)
│   ├── proxy.wsdl      — описание нашего сервиса (2 операции)
│   ├── service.js      — логика операций и преобразование в JSON
│   └── cbrClient.js    — SOAP-клиент к ЦБ (3 запроса)
├── package.json
└── README.md
```

## Запуск

```bash
npm install
```

Первое окно терминала — прокси:

```bash
npm run proxy
# Прокси запущен. WSDL: http://localhost:8000/wsdl?wsdl
```

Второе окно терминала — клиент:

```bash
# список валют на текущую дату
node client/client.js valutes

# динамика курса валюты за период
node client/client.js valute R01010 01.03.2023 15.03.2023
```