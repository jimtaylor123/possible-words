import { test, expect } from '@playwright/test';

test.describe('About page', () => {
    test('about page renders the brand story', async ({ page }) => {
        await page.goto('/about');

        await expect(page).toHaveURL(/\/about$/);
        await expect(page.getByRole('heading', { name: 'What Is PossibleWords?' })).toBeVisible();
        await expect(page.getByText(/Unclaimed territory/)).toBeVisible();
    });

    test('navigation links reach the about page', async ({ page }) => {
        await page.goto('/');

        const aboutLink = page.locator('nav').getByRole('link', { name: /About/i });
        await aboutLink.click();

        await expect(page).toHaveURL(/\/about$/);
    });

    for (const mode of ['dark', 'light']) {
        test(`callout cards are readable in ${mode} mode`, async ({ page }) => {
            await page.addInitScript(value => window.localStorage.setItem('pw-mode', value), mode);
            await page.goto('/about');
            await expect(page.locator('html')).toHaveAttribute('data-mode', mode);

            for (const text of [/road map of a culture/, /Think of it like this/, /Imagine if only/, /limits of my language/, /Ludwig Wittgenstein/, /claim a word nobody/]) {
                const contrast = await page.locator('.prose').getByText(text).evaluate(element => {
                    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
                    const luminance = color => {
                        context.clearRect(0, 0, 1, 1);
                        context.fillStyle = color;
                        context.fillRect(0, 0, 1, 1);
                        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
                            .map(value => value / 255)
                            .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
                        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
                    };
                    const card = element.closest('blockquote, .rounded-xl');
                    const style = getComputedStyle(card);
                    const backgrounds = style.backgroundImage === 'none'
                        ? [style.backgroundColor]
                        : [style.getPropertyValue('--tw-gradient-from'), style.getPropertyValue('--tw-gradient-to')];
                    const ink = luminance(getComputedStyle(element).color);
                    return Math.min(...backgrounds.map(luminance).map(background =>
                        (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05)));
                });

                expect(contrast, `${text} contrast`).toBeGreaterThanOrEqual(4.5);
            }
        });
    }
});
