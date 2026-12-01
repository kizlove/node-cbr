// ==========================================================
//  SOAP-сервер-прокси.
//  Принимает вызовы от нашего клиента и ходит в ЦБ через
//  SOAP-клиент из cbrClient.js.
// ==========================================================

const fs = require('fs');
const path = require('path');
const express = require('express');
const soap = require('soap');

const service = require('./service');

const PORT = 8000;

// описание нашего сервиса
const wsdlXml = fs.readFileSync(path.join(__dirname, 'proxy.wsdl'), 'utf8');

const app = express();

// Обычная страница, чтобы было видно, что сервер запустился
app.get('/', function (req, res) {
    res.send('Прокси ЦБ работает. WSDL: <a href="/wsdl?wsdl">/wsdl?wsdl</a>');
});

// Реализация операций сервиса.
// Ключи должны совпадать с названиями из WSDL: сервис -> порт -> операция.
const soapService = {
    CbrProxyService: {
        CbrProxyPort: {
            // getValutes() -> JSON со списком валют на текущую дату
            getValutes: async function () {
                const list = await service.getValutes();
                console.log('[getValutes] валют в ответе:', list.length);

                return { result: JSON.stringify(list) };
            },

            // getValute(code, dateFrom, dateTo) -> JSON с курсом за период
            getValute: async function (args) {
                const list = await service.getValute(args.code, args.dateFrom, args.dateTo);
                console.log('[getValute]', args.code, 'точек в ответе:', list.length);

                return { result: JSON.stringify(list) };
            }
        }
    }
};

app.listen(PORT, function () {
    console.log('Прокси запущен. WSDL: http://localhost:' + PORT + '/wsdl?wsdl');
    console.log('Не закрывайте это окно, пока работает клиент.');
});

// soap.listen сам добавит маршрут /wsdl к нашему express-приложению
soap.listen(app, '/wsdl', soapService, wsdlXml);
