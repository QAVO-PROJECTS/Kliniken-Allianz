// Maps the V2 inquiry form onto POST /Contact/create-contact (Kliniken-API.md, Bölmə 1
// "Forma → body" and "Haradan açılıb → hansı ID").
//
// Destination, specialty, residence country and contact method go in their own fields.
// The clinic / sanatorium / service names in the form are editable: the record's id is
// sent only while the visitor keeps the name the page filled in. Anything sent without
// an id stays a labelled line at the top of `description` ("Klinika: …", "Xidmət: …",
// "Addım: …"; Azerbaijani labels, parsed back by the CMS's parseDescription).

/** Context ids that stand behind the prefilled "service" text (the record the page is about). */
const SERVICE_IDS = ['serviceId', 'tourId', 'otelId', 'newspaperId', 'processId', 'additionalServiceId'];

const text = (value) => String(value ?? '').trim();

/**
 * @param {object} values    form values
 * @param {object} context   what openInquiry() received: names plus clinicId, sanatoriumId, SERVICE_IDS
 * @param {object} extra     residence (Azerbaijani name), language, sourcePage, clientRequestId,
 *                           documentIds, uploadToken
 */
export function toContactPayload(values, context = {}, extra = {}) {
    const kept = (field) => Boolean(text(context[field])) && text(values[field]) === text(context[field]);

    const clinicLinked = Boolean(context.clinicId) && kept('clinic');
    const sanatoriumLinked = Boolean(context.sanatoriumId) && kept('sanatorium');
    const serviceIds = Object.fromEntries(SERVICE_IDS.filter((key) => context[key]).map((key) => [key, context[key]]));
    const serviceLinked = Object.keys(serviceIds).length > 0 && (!text(context.service) || kept('service'));

    const lines = [
        ['Klinika', !clinicLinked && text(values.clinic)],
        ['Sanatoriya', !sanatoriumLinked && text(values.sanatorium)],
        ['Xidmət', !serviceLinked && text(values.service)],
        ['Addım', text(values.step)],
    ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`);

    const email = text(values.email);
    const documentIds = extra.documentIds ?? [];

    // undefined fields are dropped by JSON.stringify.
    return {
        name: text(values.name),
        surname: text(values.surname),
        phoneNumber: text(values.phone),
        email: email || undefined,
        description: [...lines, ...(lines.length ? [''] : []), text(values.message)].join('\n'),
        countryId: values.destination || undefined,
        // The API reads a specialty key only together with countryId.
        specialtyId: values.destination && values.specialty ? values.specialty : undefined,
        residenceCountry: extra.residence || undefined,
        preferredContactMethod: values.contactMethod || undefined,
        consentAccepted: true,
        language: extra.language || undefined,
        sourcePage: extra.sourcePage || undefined,
        clientRequestId: extra.clientRequestId || undefined,
        clinicId: clinicLinked ? context.clinicId : undefined,
        sanatoriumId: sanatoriumLinked ? context.sanatoriumId : undefined,
        ...(serviceLinked ? serviceIds : {}),
        ...(documentIds.length ? { documentIds, uploadToken: extra.uploadToken } : {}),
    };
}

/** API field (errors[].field) → form field. */
export const FORM_FIELD = {
    name: 'name',
    surname: 'surname',
    phoneNumber: 'phone',
    email: 'email',
    description: 'message',
    countryId: 'destination',
    specialtyId: 'specialty',
    residenceCountry: 'residence',
    consentAccepted: 'consent',
    preferredContactMethod: 'contactMethod',
    documentIds: 'files',
};
