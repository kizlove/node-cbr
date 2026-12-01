// ==========================================================
//  SOAP-клиент №2 — запросы к веб-службе ЦБ РФ
//  WSDL: https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL
// ==========================================================

const soap = require('soap');

const WSDL_URL = 'https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL';

// Клиент создаётся один раз и переиспользуется, иначе на каждый
// наш запрос пришлось бы заново скачивать описание сервиса ЦБ.
let clientPromise = null;

function getClient() {
    if (!clientPromise) {
        clientPromise = soap.createClientAsync(WSDL_URL);
    }
    return clientPromise;
}

// Небольшая хитрость: у ЦБ часть данных лежит в тегах, а часть —
// в XML-атрибутах. node-soap выносит атрибуты в отдельный объект
// attributes, поэтому проверяем оба места.
function field(item, name) {
    if (item.attributes && item.attributes[name] !== undefined) {
        return item.attributes[name];
    }
    return item[name];
}

// Курсы всех валют на конкретную дату
async function getCursOnDate(date) {
    const client = await getClient();
    const [response] = await client.GetCursOnDateXMLAsync({
        On_date: date.toISOString()
    });

    const data = response.GetCursOnDateXMLResult.ValuteData;
    return data && data.ValuteCursOnDate ? data.ValuteCursOnDate : [];
}

// Справочник валют (Seld = false — берём все валюты)
async function getEnumValutes() {
    const client = await getClient();
    const [response] = await client.EnumValutesXMLAsync({ Seld: false });

    const data = response.EnumValutesXMLResult.ValuteData;
    return data && data.EnumValutes ? data.EnumValutes : [];
}

// Динамика курса одной валюты за период
async function getCursDynamic(from, to, valutaCode) {
    const client = await getClient();
    const [response] = await client.GetCursDynamicXMLAsync({
        FromDate: from.toISOString(),
        ToDate: to.toISOString(),
        ValutaCode: valutaCode
    });

    const data = response.GetCursDynamicXMLResult.ValuteData;
    return data && data.ValuteCursDynamic ? data.ValuteCursDynamic : [];
}

module.exports = { getCursOnDate, getEnumValutes, getCursDynamic, field };
