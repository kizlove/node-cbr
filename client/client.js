// ==========================================================
//  SOAP-клиент №1 — наш пользователь.
//  Обращается к прокси (localhost:8000) и печатает JSON.
//
//  Запуск:
//    node client/client.js valutes
//    node client/client.js valute R01010 01.03.2023 15.03.2023
// ==========================================================

const soap = require('soap');

const PROXY_WSDL = 'http://localhost:8000/wsdl?wsdl';

function printHelp() {
    console.log('');
    console.log('Как пользоваться:');
    console.log('  node client/client.js valutes');
    console.log('      — курсы всех валют на текущую дату');
    console.log('');
    console.log('  node client/client.js valute <код> <дата с> <дата по>');
    console.log('      — динамика курса валюты за период, например:');
    console.log('        node client/client.js valute R01010 01.03.2023 15.03.2023');
    console.log('');
    console.log('Дату можно писать как 01.03.2023, 1/3/2023 или 2023-03-01.');
    console.log('');
}

async function main() {
    // разбираем аргументы командной строки
    const args = process.argv.slice(2);
    const command = args[0];

    if (command !== 'valutes' && command !== 'valute') {
        printHelp();
        return;
    }

    // подключаемся к нашему прокси по его WSDL
    const client = await soap.createClientAsync(PROXY_WSDL);

    if (command === 'valutes') {
        const [response] = await client.getValutesAsync({});
        const list = JSON.parse(response.result);

        console.log(JSON.stringify(list, null, 2));
        console.log('// всего валют: ' + list.length);
        return;
    }

    // command === 'valute'
    const code = args[1];
    const dateFrom = args[2];
    const dateTo = args[3];

    if (!code || !dateFrom || !dateTo) {
        printHelp();
        return;
    }

    const [response] = await client.getValuteAsync({
        code: code,
        dateFrom: dateFrom,
        dateTo: dateTo
    });

    const list = JSON.parse(response.result);

    console.log(JSON.stringify(list, null, 2));
    console.log('// точек за период: ' + list.length);
}

// Ошибку прокси node-soap отдаёт служебной строкой вида
// "SOAP-ENV:Server: InternalServerError: Error: <наш текст>",
// поэтому оставляем только понятную часть.
main().catch(function (error) {
    let text = error.message || String(error);

    const fault = error.root && error.root.Envelope && error.root.Envelope.Body
        ? error.root.Envelope.Body.Fault
        : null;

    if (fault && fault.faultstring) {
        text = fault.faultstring;
    }

    const index = text.lastIndexOf('Error: ');
    if (index !== -1) {
        text = text.slice(index + 'Error: '.length);
    }

    if (error.code === 'ECONNREFUSED') {
        console.error('Не удалось подключиться к прокси. Сначала запустите: npm run proxy');
    } else {
        console.error('Ошибка сервиса:', text);
    }

    process.exit(1);
});
