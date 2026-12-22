// Maps the V2 inquiry form onto the existing backend contract
// (POST /Contact/create-contact: name, surname, email, phoneNumber, description).
//
// The backend has no fields yet for destination, specialty, clinic, residence
// country or contact method, so they are written as labelled lines at the top
// of `description` (Azerbaijani labels: the admin panel is read in Azerbaijani).
// Medical documents need a new upload endpoint: until the backend adds one,
// the selected files are NOT sent. See the backend notes for the new contract.

const AZ_DESTINATIONS = { germany: 'Almaniya', turkey: 'Türkiyə', azerbaijan: 'Azərbaycan' };
const AZ_METHODS = { whatsapp: 'WhatsApp', call: 'Zəng', email: 'E-poçt' };

/**
 * @param {object} values      form values
 * @param {object} labels      display names resolved in the UI: specialty, residence
 */
export function toContactPayload(values, labels) {
    const lines = [
        ['İstiqamət', AZ_DESTINATIONS[values.destination]],
        ['İxtisas', labels.specialty],
        ['Klinika', values.clinic],
        ['Sanatoriya', values.sanatorium],
        ['Xidmət', values.service],
        ['Addım', values.step],
        ['Yaşadığı ölkə', labels.residence],
        ['Əlaqə üsulu', AZ_METHODS[values.contactMethod]],
    ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`);

    return {
        name: values.name.trim(),
        surname: values.surname.trim(),
        email: values.email.trim(),
        phoneNumber: values.phone.trim(),
        description: [...lines, '', values.message.trim()].join('\n'),
    };
}
