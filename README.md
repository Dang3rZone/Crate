<p align="center"><img src="web/public/crate-logo.png" alt="Crate" width="240"></p>

# Crate

A store for PS5 payloads, by Dang3rZone. Crate brings together the payload lists the community already uses, removes the repeats and keeps the payloads people actually trust. You add it to Payload Manager once and it stays up to date on its own.

## Add Crate to Payload Manager

Jailbreak first. On firmware up to 13.60 the WebKit autoloader in Essentials does it each time you turn the console on. On 14.00 to 14.42, follow [ElNino](https://github.com/BreadJS/elnino)'s steps.

You choose in [the store](https://dang3rzone.github.io/Crate/) on your phone or PC, and Payload Manager does the rest on the PS5. The store is in English, or in Spanish when that's your browser's first language. Payload descriptions stay as their authors wrote them.

1. Copy one of these:
   * Crate, the main list: `https://dang3rzone.github.io/Crate/payloads.json`
   * Crate: needs love, small payloads still being worked on: `https://dang3rzone.github.io/Crate/love.json`
   * Crate: essentials, a starter set picked by Dang3rZone: `https://dang3rzone.github.io/Crate/essentials.json`
2. On the PS5, open Payload Manager and go to Settings, Manage Sources. It shows a QR code and an address.
3. Scan the code with your phone, or type the address in your PC's browser. Payload Manager opens there.
4. On that page, go to Settings, Manage Sources, press Add Source, paste the URL and press Add.
5. Back on the PS5, the payloads are in Get Payloads.

You can add more than one. Payload Manager downloads, checks and updates the payloads as usual.

## Make your own list

Press "Add to my list" on the payloads you want, then add the URL from the My list tab to Payload Manager. Change the list whenever you like and the URL stays the same.

There are no accounts. A small [Worker](worker/index.ts) keeps the ids you picked and a hash of your edit token, and the payloads always come from Crate's catalog. The token stays in your browser, so keep the private edit link if you want to change the list from another device or after clearing your browser.

A list holds up to 200 payloads, and one network can make up to 10 new lists a day. Editing a list you have doesn't count. To count new lists the Worker keeps a hash of your address for two days, never the address itself.

## Star a payload on Crate

Press ☆ on any payload to star it on Crate, and press it again to take the star back. Sort by Most starred on Crate to see what people here like. There are no accounts and no cookies. Your browser remembers what you starred, and the [Worker](worker/index.ts) only keeps a count per payload, nothing about you. GitHub stars still decide which list a payload is in, and the Star on GitHub button helps its author most.

## See what's new

The store's What's new tab shows every payload added or updated in the last 30 days. To get the same in a feed reader, add `https://dang3rzone.github.io/Crate/feed.xml`.

## How payloads are picked

Apart from two short lists explained below, replaced payloads and Essentials, Crate doesn't pick payloads by hand. Every 6 hours it rebuilds the lists from the sources below with the same public rules, so the lists follow what the community uses. A payload that downloads from its own GitHub repo also follows that repo's latest full release, so an update shows up within hours even when the sources are behind. Nobody gets in or out because of who they are.

**Sources**, in this order:

| Source | Trusted |
| --- | --- |
| Payloads atlas | Yes |
| Payload Manager's official mirror | Yes |
| PS5LinkCentralizer | No |
| PS5 Payloads Repo by TheWizWiki | No |
| [Community payloads](community), added through Crate | No |

The two trusted sources are the lists Payload Manager users already rely on. Entries from the other sources only count when their download is a release of the same GitHub repo the stars are counted on. That stops a list from pointing a popular repo's name at some other file. Sources that host their own copies of payloads are left out, because their files can't be checked against the author's release.

Community payloads are the ones people send in. The repo has to be at least 30 days old, and Dang3rZone looks at each payload before it goes in, to keep malware out. Nobody checks every new release after that. From there they follow the same rules as the rest.

**Lists**

* **Crate** takes payloads whose GitHub repo has 50 stars or more. A payload that earned them stays, even when it's finished and nothing new gets added.
* **Crate: needs love** takes payloads under 50 stars that had a commit in the last 90 days. They are newer or smaller projects that deserve a look and a star.

**Everything else is left out**: payloads without a GitHub repo, repos that no longer exist, small repos nobody worked on in 90 days, entries missing what Payload Manager needs, and the same file listed twice under another name.

**Replaced payloads** are left out too, so nobody has to choose between three versions of the same thing. This is a list kept by hand in [indexer/replaced.ts](indexer/replaced.ts), with what to use instead and why. If you still need one of them, open an issue. A pre-release is left out when the stable version is listed. Payloads that only exist as a beta stay.

## Essentials

Essentials is the one list Crate doesn't build by its rules. It's a short starter set picked by Dang3rZone for someone who just jailbroke, at most 8 payloads, each with the reason it's there. Haul is in it and it's Dang3rZone's own project, so take that pick with that in mind. The picks live in [indexer/essentials.ts](indexer/essentials.ts), and you can suggest a change with an issue like anything else.

## Why isn't a payload listed?

Every run publishes [report.json](https://dang3rzone.github.io/Crate/report.json) with each payload that was left out and the reason. The rules only change with a release of Crate, so what you see is always what the rules above produced.

## Suggest a payload, a source or a rule

Crate should reflect what the community needs. If a payload is missing, yours or someone else's, [fill in this form](https://github.com/Dang3rZone/Crate/issues/new?template=payload.yml). It follows the same rules as every other payload. You can also [add it yourself](community/README.md) with a pull request. If you know a source that should be read or think a rule is wrong, open an issue and say why.

## Credits

The payload lists come from the payloads atlas by lucaszhongsj, Payload Manager's mirror by itsPLK, PS5LinkCentralizer by pedrohti and the PS5 Payloads Repo by TheWizWiki. Stars and activity come from GitHub. The payloads belong to their authors.
