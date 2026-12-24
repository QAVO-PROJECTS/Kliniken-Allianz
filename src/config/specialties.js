// Specialties offered per destination (Figma "İxtisas seçimi" pages).
// Labels are i18n keys under "specialties.*". The lists are static until the
// CMS exposes them; the Azerbaijan "other" list is still pending client approval
// (design note 101:12623) and that status is not shown on the site.
import {
    Bone, Brain, ClipboardCheck, Droplets, Eye, FileSearch, HeartPulse, Leaf,
    LayoutGrid, Ribbon, ScanFace, Scissors, Smile, Sparkles,
} from 'lucide-react';

export const SPECIALTY_ICONS = {
    oncology: Ribbon,
    cardiology: HeartPulse,
    orthopedicsSpine: Bone,
    neurologyNeurosurgery: Brain,
    urology: Droplets,
    ophthalmology: Eye,
    dermatology: ScanFace,
    plasticAesthetic: Scissors,
    checkup: ClipboardCheck,
    secondOpinion: FileSearch,
    dental: Smile,
    aesthetics: Sparkles,
    plasticSurgery: Scissors,
    sanatoriums: Leaf,
    other: LayoutGrid,
};

const ABROAD = [
    'oncology', 'cardiology', 'orthopedicsSpine', 'neurologyNeurosurgery', 'urology',
    'ophthalmology', 'dermatology', 'plasticAesthetic', 'checkup', 'secondOpinion',
];

/**
 * featured: wide navy card that links to a list page instead of the form.
 * cards:    specialty cards that open the inquiry form.
 * other:    the "Digər" card expands a panel with these options.
 */
export const DESTINATION_SPECIALTIES = {
    germany: { cards: ABROAD },
    turkey: { cards: ABROAD },
    azerbaijan: {
        featured: { key: 'sanatoriums', to: '/sanatoriums' },
        cards: ['checkup', 'dental', 'aesthetics', 'plasticSurgery'],
        other: [
            'neurology', 'orthopedicsTrauma', 'cardiacSurgery', 'bariatric', 'ivf',
            'dermatology', 'hairTransplant', 'oncology', 'hepatology', 'ophthalmology',
            'pediatrics', 'urology', 'physiotherapy', 'surgery', 'endocrinology',
        ],
    },
};

/** Specialty keys selectable in the inquiry form for a destination. */
export function specialtiesFor(destination) {
    const config = DESTINATION_SPECIALTIES[destination];
    if (!config) return [];
    return [...config.cards, ...(config.other ?? []).filter((key) => !config.cards.includes(key))];
}
