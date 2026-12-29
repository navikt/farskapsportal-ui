import { render, screen } from 'test-utils';
import { expect, test, vi } from 'vitest';
import DatePresentation from 'components/date-presentation/DatePresentation';
import FormattedMessageWithExternalLink from 'components/formatted-message-with-external-link/FormattedMessageWithExternalLink';

test.each([
    { language: 'nb', expected: '29. februar 2028' },
    { language: 'nn', expected: '29. februar 2028' },
    { language: 'en', expected: 'February 29, 2028' },
] as const)('should show the due date in $language', ({ language, expected }) => {
    vi.stubEnv('TZ', 'Europe/Oslo');

    try {
        render(<DatePresentation date="2028-02-29" />, { store: { language } });

        expect(screen.getByText(expected)).not.toBeNull();
    } finally {
        vi.unstubAllEnvs();
    }
});

test.each([
    {
        language: 'nb',
        linkText: 'her',
        href: 'https://www.skatteetaten.no/person/folkeregister/fodsel-og-navnevalg/barn-fodt-i-norge/',
    },
    {
        language: 'nn',
        linkText: 'her',
        href: 'https://www.skatteetaten.no/nn/person/folkeregister/fodsel-og-namneval/barn-fodt-i-norge/',
    },
    {
        language: 'en',
        linkText: 'here',
        href: 'https://www.skatteetaten.no/en/person/national-registry/birth-and-name-selection/children-born-in-norway/',
    },
] as const)('should show the translated link in $language', ({ language, linkText, href }) => {
    render(
        <FormattedMessageWithExternalLink
            textId="oversikt.moreInfoPanels.hvaSkjerNaa.content"
            linkId="oversikt.moreInfoPanels.hvaSkjerNaa.link"
        />,
        { store: { language } },
    );

    expect(screen.getByRole('link', { name: linkText }).getAttribute('href')).toBe(href);
});
