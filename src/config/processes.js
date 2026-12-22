// V2 treatment process pages (Figma "Prosess şablonu": 124:11973 Azerbaijan,
// 126:13786 Germany, 128:30905 Turkey). One template; each route has its own
// step order (design notes 125:26540, 126:29298, 128:32818).
//
// Step titles live under "processV2.steps.<key>". An approved explanation goes
// under "processV2.explanations.<route>.<key>"; until one exists the step shows
// only its title (unapproved text is never published). Duration and required
// documents are not shown at all until the client confirms them.
import azerbaijanStep from '../assets/v2/process/step-azerbaijan.jpg';
import germanyStep from '../assets/v2/process/step-germany.jpg';
import turkeyStep from '../assets/v2/process/step-turkey.jpg';
import { findCountry } from './countries.js';

export const PROCESSES = [
    {
        key: 'azerbaijan',
        slug: 'treatment-in-azerbaijan',
        navKey: 'treatmentAzerbaijan',
        // Figma names the photos process-az-01…11.jpg; only 01 is delivered, so it stands in for all.
        stepImage: azerbaijanStep,
        steps: ['application', 'documents', 'offer', 'visaInvitation', 'airportMeeting', 'transfer', 'stay', 'clinicInterpreter', 'leisure', 'return', 'followUp'],
    },
    {
        key: 'germany',
        slug: 'treatment-in-germany',
        navKey: 'treatmentGermany',
        stepImage: germanyStep,
        steps: ['application', 'translation', 'clinicOpinion', 'schengenVisa', 'ticket', 'meeting', 'interpreter', 'treatment', 'return', 'control'],
    },
    {
        key: 'turkey',
        slug: 'treatment-in-turkey',
        navKey: 'treatmentTurkey',
        stepImage: turkeyStep,
        steps: ['application', 'translation', 'clinicOpinion', 'visaCheck', 'ticket', 'meeting', 'interpreter', 'treatment', 'return', 'control'],
    },
].map((p) => ({ ...p, path: `/services/${p.slug}`, country: findCountry(p.key) }));

export const findProcess = (slug) => PROCESSES.find((p) => p.slug === slug) ?? null;
