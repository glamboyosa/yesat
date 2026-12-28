import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { expect, test, type Browser, type Page } from '@playwright/test'

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

declare global {
  interface Window {
    axe: typeof import('axe-core')
  }
}

const SHOTS = process.env.SHOTS_DIR

const check = async (page: Page, name: string) => {
  // Contrast can only be judged once entrance animations have settled.
  await page.evaluate(() =>
    Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => null)),
    ),
  )

  if (SHOTS)
    await page.screenshot({
      path: `${SHOTS}/${test.info().project.name}-${name}.png`,
      fullPage: true,
    })
  // Next streams the title in after a refresh. This fails if it never lands.
  await expect(page).toHaveTitle(/Yes At/)
  await page.addScriptTag({ path: axePath })

  const problems = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    })

    return violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)
  })

  expect(problems, name).toEqual([])

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )

  expect(overflow, `${name} scrolls sideways`).toBe(0)

  // Tags clip what doesn't fit, and a cut-off price reads as a smaller one.
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('.tag, .tag-top')].flatMap((tag) =>
      tag.scrollWidth > tag.clientWidth ? [tag.textContent] : [],
    ),
  )

  expect(cut, `${name} cuts off a price`).toEqual([])
}

const createPlan = async (page: Page, people: number, prices: string[]) => {
  await page.goto('/new')
  await page.getByLabel('Plan', { exact: true }).fill('Test trip to the lake')
  // The live site picks a currency from the visitor's country.
  await page.getByLabel('Currency').selectOption('USD')

  for (const [index, price] of prices.entries()) {
    if (index > 0)
      await page.getByRole('button', { name: 'Add another option' }).click()
    await page.getByLabel(`Price ${index + 1}`, { exact: true }).fill(price)
  }

  await page.getByLabel('What the price covers').fill('House and food')

  for (let size = 6; size > people; size--)
    await page.getByRole('button', { name: 'One fewer' }).click()
  await page.getByLabel('Your name').fill('Ana')
  await page.getByRole('button', { name: 'Make the plan' }).click()
  await page.waitForURL(/\/p\//)

  return page.url()
}

const answer = async (page: Page, price: string) => {
  await page.getByRole('radio', { name: price }).check({ force: true })
  await page.getByRole('button', { name: 'Seal my answer' }).click()
}

const guest = async (
  browser: Browser,
  url: string,
  name: string,
  price: string,
) => {
  const page = await (
    await browser.newContext(test.info().project.use)
  ).newPage()

  await page.goto(url)
  await page.getByLabel('Your name').fill(name)
  await answer(page, price)
  await expect(page.getByLabel('Your name')).toBeHidden()

  return page
}

test('a group finds its price without anyone seeing a number', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  await check(page, '1-home')
  const url = await createPlan(page, 5, ['900', '600', '350'])
  await check(page, '2-answer')
  await answer(page, '$900')
  await expect(
    page.getByRole('heading', { name: '1 of 5 sealed' }),
  ).toBeVisible()

  await guest(browser, url, 'Ben', '$900')
  await guest(browser, url, 'Cal', '$600')
  const last = await guest(browser, url, 'Dee', '$900')
  await expect(
    last.getByRole('heading', { name: '4 of 5 sealed' }),
  ).toBeVisible()
  // Everything the browser was sent, not only what is drawn.
  expect(await (await last.request.get(url)).text()).not.toMatch(
    /"limit\\?":600/,
  )
  await check(last, '3-waiting')

  await guest(browser, url, 'Eve', '$900')
  // Ana's phone catches up without a reload.
  await expect(
    page.getByRole('heading', { name: 'Everyone’s a yes at $600' }),
  ).toBeVisible({ timeout: 15_000 })
  await expect(
    page.getByRole('listitem').filter({ hasText: '$900' }),
  ).toContainText('Works for most')
  await check(page, '4-results')

  await page.goto('/plans')
  await expect(
    page.getByRole('link', { name: /Test trip to the lake.*\$600/ }),
  ).toBeVisible()
  await check(page, '5-plans')
})

test('the organiser opens early and learns no price works', async ({
  page,
  browser,
}) => {
  const url = await createPlan(page, 4, ['1200000', '800', '500'])
  await answer(page, '$1,200,000')
  await guest(browser, url, 'Ben', '$800')
  const none = await guest(browser, url, 'Cal', 'None of these work for me')
  await expect(
    none.getByRole('heading', { name: '3 of 4 sealed' }),
  ).toBeVisible()
  await expect(
    none.getByRole('button', { name: 'Open results now' }),
  ).toHaveCount(0)

  await page
    .getByRole('button', { name: 'Open results now' })
    .click({ timeout: 15_000 })
  await check(page, '6-open-early')
  await page.getByRole('button', { name: 'Open results', exact: true }).click()
  // The button is gone, so focus follows to the new heading.
  await expect(
    page.getByRole('heading', { name: 'No price works for everyone' }),
  ).toBeFocused()
  await expect(
    page.getByText('3 of 4 answered: Ana, Ben, and Cal.'),
  ).toBeVisible()
  await check(page, '7-no-match')
})

test('a plan with one price reaches its result', async ({ page, browser }) => {
  const url = await createPlan(page, 3, ['900'])
  await answer(page, '$900')
  await guest(browser, url, 'Ben', '$900')
  const cal = await guest(browser, url, 'Cal', 'This doesn’t work for me')
  await expect(
    cal.getByRole('heading', { name: 'No price works for everyone' }),
  ).toBeVisible()
  await expect(
    cal.getByRole('button', { name: 'Tell the group' }),
  ).toBeVisible()
  await check(cal, '7-one-price-result')
})

test('a private link moves the plan to another phone', async ({
  page,
  browser,
}) => {
  const url = await createPlan(page, 3, ['900'])
  await answer(page, '$900')
  await page.getByRole('button', { name: 'Get its private link' }).click()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', {
      value: async (data: { url: string }) => {
        document.title = data.url
      },
    })
  })
  await expect(page.getByText('Send this link to yourself.')).toBeFocused()
  await page.getByRole('button', { name: 'Save my private link' }).click()
  await expect(page).toHaveTitle(/\/k\//)
  const link = await page.title()

  const phone = await (
    await browser.newContext(test.info().project.use)
  ).newPage()

  await phone.goto(link)
  await phone.getByRole('button', { name: 'Move it here' }).click()
  await phone.waitForURL(url)
  await expect(
    phone.getByRole('button', {
      name: 'Get its private link',
    }),
  ).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Your name')).toBeVisible()
})

test('a pasted private link brings a plan into an installed app', async ({
  page,
  browser,
}) => {
  const url = await createPlan(page, 3, ['900'])
  await answer(page, '$900')
  await page.getByRole('button', { name: 'Get its private link' }).click()
  await page.evaluate(() => {
    // Without a share sheet the button copies the whole message.
    Reflect.deleteProperty(Navigator.prototype, 'share')
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.title = text
        },
      },
    })
  })
  await page.getByRole('button', { name: 'Save my private link' }).click()
  await expect(page).toHaveTitle(/My Yes At plan: .*\/k\//)
  const copied = await page.title()

  const app = await (
    await browser.newContext(test.info().project.use)
  ).newPage()

  await app.goto('/plans')
  await app.getByRole('button', { name: 'Add an existing plan' }).click()
  const field = app.getByLabel('Paste the plan’s private link')
  await expect(field).toBeFocused()
  await field.fill(url)
  await app.getByRole('button', { name: 'Add this plan' }).click()
  await expect(app.getByText('That isn’t a private link.')).toBeVisible()
  await check(app, '13-move-here')
  await field.fill(copied)
  await app.getByRole('button', { name: 'Add this plan' }).click()
  await app.waitForURL(url)
  await expect(
    app.getByRole('heading', { name: '1 of 3 sealed' }),
  ).toBeVisible()
})

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) '

test('each browser is told how to get the app', async ({ browser }) => {
  const visit = async (userAgent?: string) => {
    const page = await (
      await browser.newContext({ ...test.info().project.use, userAgent })
    ).newPage()

    await page.goto('/plans')

    return page
  }

  const app = (page: Page) =>
    page.getByRole('region', { name: 'Get the Yes At app' })

  for (const name of ['Version/18.0', 'CriOS/143.0']) {
    const page = await visit(`${IPHONE}${name} Mobile Safari/604.1`)
    await expect(app(page)).toContainText('Tap Share in your browser.')
    await check(page, '14-app-steps')

    const url = await createPlan(page, 3, ['900'])
    await answer(page, '$900')
    await expect(app(page)).toBeVisible()
    await check(page, '14-organiser')

    const friend = await visit(`${IPHONE}${name} Mobile Safari/604.1`)
    await friend.goto(url)
    await friend.getByLabel('Your name').fill('Ben')
    await answer(friend, '$900')
    await expect(
      friend.getByRole('heading', { name: '2 of 3 sealed' }),
    ).toBeVisible()
    await expect(app(friend)).toBeHidden()
  }

  // Browsers inside other apps: Instagram, then one that names nothing.
  for (const name of ['Instagram 400.0 Safari/604.1', '15E148']) {
    const page = await visit(`${IPHONE}Mobile ${name}`)
    await expect(
      page.getByRole('button', { name: 'Add an existing plan' }),
    ).toBeVisible()
    await expect(app(page)).toBeHidden()
  }

  // Chromium decides for itself when to offer this, so the test sends it.
  const android = await visit()
  const install = app(android).getByRole('button', { name: 'Install it' })

  // Resent until the page's own code has loaded and is listening.
  await expect(async () => {
    await android.evaluate(() => {
      const event = new Event('beforeinstallprompt')
      Object.assign(event, {
        prompt: async () => {
          document.title = 'Prompted'
        },
      })
      window.dispatchEvent(event)
    })
    await expect(install).toBeVisible({ timeout: 500 })
  }).toPass()
  await install.click()
  await expect(android).toHaveTitle('Prompted')
  await expect(app(android)).toBeHidden()
})

test('mistakes keep what was typed, and a repeated price counts once', async ({
  page,
}) => {
  await page.goto('/new')
  await page.getByLabel('Currency').selectOption('USD')
  await page.getByLabel('Plan', { exact: true }).fill('Dinner')
  await page.getByLabel('Your name').fill('Ana')
  const submit = page.getByRole('button', { name: 'Make the plan' })
  await submit.click()
  await expect(page.getByText('Add at least one price.')).toBeVisible()
  // Tabbing back to a price and typing replaces it.
  await page.getByLabel('Price 1', { exact: true }).fill('1200')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.type('50')
  // Controls that vanish or switch off must not drop the keyboard's place.
  const add = page.getByRole('button', { name: 'Add another option' })
  await add.click()
  await page.getByLabel('Price 2', { exact: true }).fill('50.99')

  for (let i = 0; i < 3; i++) await add.click()
  await expect(add).toHaveCount(0)
  await expect(page.getByLabel('Price 5', { exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Remove price 5' }).click()
  await page.getByRole('button', { name: 'Remove price 4' }).click()
  await expect(
    page.getByRole('group', { name: 'Possible prices per person' }),
  ).toBeFocused()
  const fewer = page.getByRole('button', { name: 'One fewer' })

  for (let i = 0; i < 4; i++) await fewer.click({ force: true })
  await expect(fewer).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('3')
  await expect(page.getByLabel('Plan', { exact: true })).toHaveValue('Dinner')
  await check(page, '8-new-error')
  await submit.click()
  await page.waitForURL(/\/p\//)
  await expect(page.getByRole('radio', { name: '$50' })).toHaveCount(1)
  await check(page, '8-one-price')
})

test('large prices fit a small phone, and early results say who answered', async ({
  page,
  browser,
}) => {
  const small = { width: 320, height: 640 }

  const fits = async (target: Page, text: string) => {
    for (const element of await target.getByText(text, { exact: true }).all()) {
      const box = await element.boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(small.width)
    }
  }

  await page.setViewportSize(small)
  await page.goto('/')
  await check(page, '9-small-home')
  await page.goto('/new')
  await page.getByLabel('Currency').selectOption('NGN')
  await page.getByLabel('Plan', { exact: true }).fill('Asoebi')
  const first = page.getByLabel('Price 1', { exact: true })
  await first.pressSequentially('100,000,000.50')
  await page.getByRole('button', { name: 'Add another option' }).click()
  await page.getByLabel('Price 2', { exact: true }).fill('1.200.000')
  await expect(first).toHaveValue('100,000,000')
  expect(
    await first.evaluate((input) => input.scrollWidth - input.clientWidth),
  ).toBeLessThanOrEqual(0)
  await page.getByLabel('Your name').fill('Ana')
  await check(page, '9-small-new')
  await page.getByRole('button', { name: 'Make the plan' }).click()
  await page.waitForURL(/\/p\//)
  await expect(page.getByText('Prices are per person, in NGN.')).toBeVisible()
  await page.getByRole('radio', { name: '₦100,000,000' }).check({ force: true })
  await fits(page, '₦100,000,000')
  await fits(page, 'My max')
  await fits(page, 'Also fine')
  await check(page, '10-small-answer')
  await answer(page, '₦100,000,000')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()

  await guest(browser, page.url(), 'Ben', '₦1,200,000')

  const cal = await (
    await browser.newContext(test.info().project.use)
  ).newPage()

  await cal.goto(page.url())
  await expect(cal.getByText('Already answered: Ana and Ben.')).toBeVisible()
  await cal.getByLabel('Your name').fill('Cal')
  await answer(cal, '₦100,000,000')

  await page
    .getByRole('button', { name: 'Open results now' })
    .click({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Open results', exact: true }).click()
  await expect(
    page.getByRole('heading', {
      name: 'Everyone who answered is a yes at ₦1,200,000',
    }),
  ).toBeVisible()
  await expect(page.getByText('Works for all who answered')).toBeVisible()

  if (SHOTS)
    await writeFile(
      `${SHOTS}/${test.info().project.name}-og.png`,
      await (await page.request.get(`${page.url()}/opengraph-image`)).body(),
    )
  await check(page, '11-small-results')
  await fits(page, '₦1,200,000')
  await page.setViewportSize({ width: 1280, height: 800 })
  await check(page, '11-wide-results')
})

test('someone who asks is notified', async ({ page, context }) => {
  // Headless browsers can't reach a push service, so only that step is faked.
  await context.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', {
      get: () => 'granted',
      configurable: true,
    })
    Notification.requestPermission = async () => 'granted'
    const endpoint = 'https://fcm.googleapis.com/fcm/send/test'

    const fake = () =>
      Object.defineProperties(Object.create(PushSubscription.prototype), {
        endpoint: { value: endpoint },
        toJSON: {
          value: () => ({ endpoint, keys: { p256dh: 'a', auth: 'b' } }),
        },
      })

    PushManager.prototype.subscribe = async () => fake()
    PushManager.prototype.getSubscription = async () => fake()
  })
  await createPlan(page, 3, ['900'])
  await answer(page, '$900')
  await page
    .getByRole('button', { name: 'Notify me when results open' })
    .click()
  await expect(
    page.getByText('We’ll notify you when results open.'),
  ).toBeFocused()
  await check(page, '12-notify')
  await page.reload()
  await expect(
    page.getByText('We’ll notify you when results open.'),
  ).toBeVisible()

  const notify = page.getByRole('button', {
    name: 'Notify me when results open',
  })

  const returnFromSettings = () =>
    page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

  // Blocked in settings while the plan stays open.
  await page.evaluate(() => {
    Object.defineProperty(Notification, 'permission', {
      get: () => 'denied',
      configurable: true,
    })
  })
  await returnFromSettings()
  await expect(notify).toBeVisible()

  // Allowed again, which leaves the browser without an address.
  await page.evaluate(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' })
    const { getSubscription, subscribe } = PushManager.prototype
    PushManager.prototype.getSubscription = async () => null
    PushManager.prototype.subscribe = async function () {
      PushManager.prototype.getSubscription = getSubscription

      return subscribe.call(this)
    }
  })
  await returnFromSettings()
  await notify.click()
  await expect(
    page.getByText('We’ll notify you when results open.'),
  ).toBeFocused()
  // The same holds for an address saved since the page loaded, and when
  // someone blocks from the address bar and never leaves the page.
  await page.evaluate(() => {
    PushManager.prototype.getSubscription = async () => null
  })
  await expect(notify).toBeVisible({ timeout: 15_000 })
})

test('a browser keeps the first tagged link it arrives from', async ({
  page,
  context,
}) => {
  const source = async () =>
    (await context.cookies()).find(({ name }) => name === 'yesat_ref')?.value

  await page.goto('/')
  expect(await source()).toBeUndefined()
  await page.goto('/?utm_source=test-link')
  expect(await source()).toBe('test-link')
  await page.goto('/?utm_source=test-later')
  await createPlan(page, 3, ['900'])
  expect(await source()).toBe('test-link')
})

test('the landing page demo, phones and questions respond', async ({
  page,
}) => {
  await page.goto('/')
  const seal = page.getByRole('button', { name: 'Seal my answer' })
  await page.getByRole('radio', { name: '$600' }).check({ force: true })

  const tag = (price: string) => page.locator('.rung', { hasText: price })
  await expect(tag('$600').getByText('My max')).toHaveCSS('opacity', '1')
  await expect(tag('$350').getByText('Also fine')).toHaveCSS('opacity', '1')
  await expect(tag('$900').locator('.stamp')).toHaveCSS('opacity', '0')
  await seal.click()
  await expect(page.getByText(/Everyone’s a yes at/).last()).toBeVisible()
  await expect(page.getByText('$600', { exact: true }).last()).toBeVisible()

  await page.getByRole('button', { name: 'Try another answer' }).click()
  await page
    .getByRole('radio', { name: 'None of these work for me' })
    .check({ force: true })
  await seal.click()
  await expect(page.getByText('No price works for everyone')).toBeVisible()

  await page
    .getByRole('radio', { name: 'The organiser’s phone' })
    .check({ force: true })
  await expect(
    page.getByRole('img', { name: /a button to open results/ }),
  ).toBeVisible()

  const answer = page.getByText('Anywhere from 3 to 30 people.')
  await expect(answer).toBeHidden()
  await page.getByText('How big can the group be?').click()
  await expect(answer).toBeVisible()
  await check(page, '13-home-used')
})

for (const reducedMotion of ['no-preference', 'reduce'] as const)
  test(`the clothesline can be pulled and settles, motion ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto('/')
    const tag = page.getByText('Pull me')
    const swing = page.locator('.origin-top').filter({ has: tag })
    const rope = page.locator('svg path[vector-effect]')

    const isStill = async () => {
      const before = await rope.getAttribute('d')
      const style = await swing.getAttribute('style')
      await page.waitForTimeout(200)

      return (
        before === (await rope.getAttribute('d')) &&
        style === (await swing.getAttribute('style'))
      )
    }

    await expect.poll(isStill, { timeout: 8000 }).toBe(true)
    const rest = (await tag.boundingBox())!
    const x = rest.x + rest.width / 2
    const y = rest.y + rest.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 120, { steps: 6 })
    await expect
      .poll(async () => (await tag.boundingBox())!.y)
      .toBeGreaterThan(rest.y + 50)

    // Shaken as hard as a person can.
    for (let turn = 0; turn < 8; turn++) {
      await page.mouse.move(x + (turn % 2 ? 250 : -250), y, { steps: 5 })
    }

    await page.mouse.up()
    await page.mouse.move(0, 700)
    await expect.poll(isStill, { timeout: 10_000 }).toBe(true)
    const after = (await tag.boundingBox())!
    expect(Math.abs(after.x - rest.x)).toBeLessThan(2)
    expect(Math.abs(after.y - rest.y)).toBeLessThan(2)
  })

test('a button works right up to its edges', async ({ page }) => {
  for (const edge of ['top', 'bottom']) {
    await page.goto('/')
    const link = page.getByRole('link', { name: 'Start a plan' }).first()
    const box = (await link.boundingBox())!
    await page.mouse.move(
      box.x + box.width / 2,
      edge === 'top' ? box.y + 1 : box.y + box.height + 4,
    )
    await page.waitForTimeout(600)
    await page.mouse.down()
    await page.waitForTimeout(100)
    await page.mouse.up()
    await page.waitForURL('/new')
  }
})
