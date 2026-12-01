// ==========================================================
//  Операции нашего SOAP-сервера: getValutes и getValute.
//  Здесь же данные ЦБ превращаются в нужный формат JSON.
// ==========================================================

const cbr = require('./cbrClient');

// ---------- вспомогательные функции ----------

// Пользователь может прислать дату как угодно: 01.03.2023,
// 1/3/2023, 2023-03-01. Поддерживаем эти три записи и последний шанс —
// стандартный парсер JavaScript.
function parseDate(text) {
    const value = String(text).trim();

    let parts = value.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/); // 01.03.2023
    if (parts) {
        return new Date(Date.UTC(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1])));
    }

    parts = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); // 2023-03-01
    if (parts) {
        return new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])));
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
        throw new Error('Не удалось разобрать дату: ' + text);
    }
    return date;
}

// Курс из ответа ЦБ. Важно помнить, что ЦБ указывает цену за номинал:
// за 1 доллар, но за 100 иен или 100 драмов. Значение берём как есть,
// поэтому у иены в ответе будет цена 100 иен (в примере из задания так же).
// Если нужна цена одной единицы, то это Vcurs / Vnom.
function rate(item) {
    return Number(Number(item.Vcurs).toFixed(4));
}

// 2023-03-01T00:00:00+03:00 -> 01.03.2023
function formatDate(text) {
    const parts = String(text).slice(0, 10).split('-');
    return parts[2] + '.' + parts[1] + '.' + parts[0];
}

// Начало текущих суток (чтобы дата не «съехала» из-за часового пояса)
function startOfDay() {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

// ---------- операции сервиса ----------

// Список валют на текущую дату
async function getValutes() {
    // Курс на сегодня + справочник валют запрашиваем параллельно
    const [curs, valutes] = await Promise.all([
        cbr.getCursOnDate(startOfDay()),
        cbr.getEnumValutes()
    ]);

    // GetCursOnDateXML возвращает не код вида R01010, а буквенный (AUD)
    // и цифровой (36). Поэтому строим словарь «буквенный код -> R-код»
    // по данным EnumValutesXML и по нему подставляем код валюты.
    const codes = {};
    valutes.forEach(function (valute) {
        const charCode = cbr.field(valute, 'VcharCode');
        const code = cbr.field(valute, 'Vcode');
        if (charCode) {
            codes[charCode] = code;
        }
    });

    return curs.map(function (item) {
        const charCode = cbr.field(item, 'VchCode');

        return {
            code: codes[charCode] || String(cbr.field(item, 'Vcode')),
            name: cbr.field(item, 'Vname'),
            value: rate(item)
        };
    });
}

// Динамика курса валюты за период
async function getValute(code, dateFrom, dateTo) {
    if (!code) {
        throw new Error('Не указан код валюты (например, R01010)');
    }

    const from = parseDate(dateFrom);
    const to = parseDate(dateTo);

    if (from > to) {
        throw new Error('Дата начала периода больше даты окончания');
    }

    const rows = await cbr.getCursDynamic(from, to, code);

    if (rows.length === 0) {
        throw new Error('По коду ' + code + ' нет данных за указанный период');
    }

    return rows.map(function (item) {
        return {
            date: formatDate(item.CursDate),
            value: rate(item)
        };
    });
}

module.exports = { getValutes, getValute, parseDate };
