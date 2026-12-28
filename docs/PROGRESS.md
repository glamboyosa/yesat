# Yes At: progress and decisions

Launch deadline: Thursday 31 December 2026, 11:59 PM WAT.
Launched means a real group of at least three finishes a plan on their own phones on the live site.

## Works

- [x] Create a plan with 1 to 5 prices for 3 to 30 people
- [x] Answer privately, change an answer until results open
- [x] Results open when the group is full, or early with 3 answers
- [x] Saved plans, and a private link that opens a plan on another phone or in the app
- [x] An app card on the home page, My plans and the organiser's plan, with steps for each browser
- [x] Share previews, daily cleanup, rate limits
- [x] Notifications when results open
- [x] Visits and new plans counted per tagged link, remembered for 30 days
- [x] An email for each tagged visit, and for each plan it leads to
- [x] Page views in Vercel Analytics
- [x] Share video and image recorded from the home page
- [x] Live at yesat.glamboyosa.xyz since 28 December

## Before launch

- [ ] Test on a real iPhone and a real Android phone, including installation
- [ ] Receive a notification on both phones
- [ ] Launch posts

## Decisions

| Decision | Why |
| --- | --- |
| Nobody sees a limit, including the organiser | It is the reason to use this over a poll |
| Results are bands, never counts | Exact counts reveal people in small groups |
| Three or four answers only show "everyone" or "not everyone" | "Most" would point at one person |
| Limits are erased in the transaction that opens results | Nothing is left to leak |
| Early results name who answered and speak only for them | The rest of the group never agreed |
| No accounts; a cookie remembers the device | Guests should answer in seconds |
| Closed plans last 30 days, unopened plans 90 | Old plans should not pile up |
| Failed queries log an error code only | Database messages include names and limits |
| Next.js, Tailwind and shadcn on Base UI | A known stack leaves more of launch week for the product |
| Notifications say only that results are open | Lock screens are not private |
| Notification addresses are deleted once used | They have no other purpose |
| Guests don't see the app card on a friend's plan | They only came to answer |
| DynaPuff for headlines and prices, Nunito for everything else | Playful, and it draws ₦ properly. Nunito covers Yoruba letters DynaPuff lacks |
| Landing page motion follows a tap, a pointer or arrival, never scrolling | Movement nobody caused gets in the way of reading |
| The organiser can't remove answers | They could swap real people for fakes and read one friend's number |
| "Tell the group" sits right under the result | Most iPhones can't get a notification, but the group chat reaches everyone |
| A private link can be pasted into My plans | An installed iPhone app has no address bar and can't share Safari's plans |
| The tapped price says "My max", cheaper ones a paler "Also fine" | Two matching green tags looked like two choices |
| The form starts with one price | Three empty cards looked like one per person |
| The first tagged link wins for 30 days | Same as Pulse, so both can be read the same way |
| Plan links are removed from alerts and analytics | The link is the only key to a plan |
| LinkedIn gets the image without the video | It can't play the video and drops the image beside it |

## Known limits

- One person can answer twice from different browsers and work out more than they should. Without accounts nothing stops this fully. Names show before results open and in the shared result.
- iPhones only allow notifications once Yes At is on the home screen. That is Apple's rule.
- The home screen app gets a copy of Safari's cookie once, from iOS 17.2. Other iPhone browsers don't promise that. For them, on older iPhones, or for plans made in Safari later, the organiser pastes a private link into My plans. Guests keep using the link in their chat.
- After blocking and allowing notifications, a plan shows the notify button again when the person comes back to it. Until they tap it, nothing arrives.
