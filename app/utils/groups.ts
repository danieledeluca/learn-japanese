export const LETTER_CATEGORIES: LetterCategory[] = [
    {
        title: 'Basic',
        groups: [
            {
                value: 'a',
                letters: ['a', 'i', 'u', 'e', 'o'],
            },
            {
                value: 'ka',
                letters: ['ka', 'ki', 'ku', 'ke', 'ko'],
            },
            {
                value: 'sa',
                letters: ['sa', 'shi', 'su', 'se', 'so'],
            },
            {
                value: 'ta',
                letters: ['ta', 'chi', 'tsu', 'te', 'to'],
            },
            {
                value: 'na',
                letters: ['na', 'ni', 'nu', 'ne', 'no'],
            },
            {
                value: 'ha',
                letters: ['ha', 'hi', 'fu', 'he', 'ho'],
            },
            {
                value: 'ma',
                letters: ['ma', 'mi', 'mu', 'me', 'mo'],
            },
            {
                value: 'ya',
                letters: ['ya', 'yu', 'yo'],
            },
            {
                value: 'ra',
                letters: ['ra', 'ri', 'ru', 're', 'ro'],
            },
            {
                value: 'wa',
                letters: ['wa', 'wo', 'n'],
            },
        ],
    },
    {
        title: 'Dakuten',
        groups: [
            {
                value: 'ga',
                letters: ['ga', 'gi', 'gu', 'ge', 'go'],
            },
            {
                value: 'za',
                letters: ['za', 'zi', 'zu', 'ze', 'zo'],
            },
            {
                value: 'da',
                letters: ['da', 'di', 'du', 'de', 'do'],
            },
            {
                value: 'ba',
                letters: ['ba', 'bi', 'bu', 'be', 'bo'],
            },
        ],
    },
    {
        title: 'Handakuten',
        groups: [
            {
                value: 'pa',
                letters: ['pa', 'pi', 'pu', 'pe', 'po'],
            },
        ],
    },
];

const LETTER_GROUPS = LETTER_CATEGORIES.flatMap((category) => category.groups);

export const ALL_GROUPS = LETTER_GROUPS.map((group) => group.value);

/** Returns the translations of the letters in the given groups. */
export function getGroupLetters(groups: string[]): string[] {
    return LETTER_GROUPS.filter((group) => groups.includes(group.value)).flatMap((group) => group.letters);
}

/** Returns the amounts to choose from, where the last one is always the total. */
export function getAmountOptions(total: number): number[] {
    return total > 0
        ? [
                ...AMOUNT_OPTIONS.filter((amount) => amount < total),
                total,
            ]
        : [];
}
