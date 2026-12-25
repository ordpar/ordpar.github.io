# About Ordpar

Ordpar is a Norwegian–English dictionary on the web. It is built on Bokmålsordboka, the Bokmål dictionary from Språkrådet and the University of Bergen, and adds an English translation to each article: the definitions, the examples and the set phrases. Every article has a page; the few we have not translated are shown in Norwegian.

Ordpar's aim is to help people learn Norwegian. Translating Bokmålsordboka into English, and later into other languages, is how we work towards that: a learner can read a Norwegian word's whole dictionary entry in a language they already know. Ordpar is free to use, with no advertisements and no account, and its English is free to reuse (see The English, below).

## This repository

This is the built site that GitHub Pages serves at ordpar.no: generated pages, styles, scripts and search files. Two kinds of file are not here: the packs of the offline copy, and the lists the sound icons look their recordings up in. They are built with the rest and served from a second address, ordpar-files.ordpar.workers.dev. It is replaced in full each time the site is updated and keeps no history, so changes made here would be lost. The scripts and styles here are built from the code in [ordpar/ordpar](https://github.com/ordpar/ordpar) and, to the extent we have any rights in them, are given under the same licence as that code, MIT-0.

## How far it has come

Nearly every article in Bokmålsordboka now has its English: 94,165 articles are translated, 85,181 for single words and 8,984 for set phrases. We are still improving the English, and we intend to add other languages. What we have decided to build next: [Coming to Ordpar](https://ordpar.no/coming/).

## Where the dictionary comes from

The Norwegian text is Bokmålsordboka, © Språkrådet (the Language Council of Norway) and the University of Bergen, published at [ordbokene.no](https://ordbokene.no/) under the [Creative Commons Attribution 4.0 International licence (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The inflection tables are built from Norsk ordbank, under the same licence. Thank you to Språkrådet and the University of Bergen for making the dictionary freely available: Ordpar could not exist without it.

## The English

The English is written with AI (Claude, by Anthropic) under Robin Fauskanger's direction and review. Each article is checked by further AI passes and by automatic checks; not every article has been read by a person. Whatever rights exist in it are given on the same terms as the Norwegian, CC BY 4.0: credit the English to Ordpar (ordpar.no), and the Norwegian to Bokmålsordboka.

## Our changes to the Norwegian

We show Bokmålsordboka's articles in a layout close to ordbokene.no's, with these changes of ours, as of its data of 23 December 2026:

- Cross-references that pointed to the wrong sense, homograph or article, corrected: 379 in 375 articles
- Words mentioned without a link, now linked to their own article: 34 in 34 articles
- Typos, punctuation and formatting corrected: 119 in 114 articles
- The more common spelling of the headword put first, where Bokmålsordboka lists it second: 4 articles
- Other corrections (word forms, a list of compounds, stray fragments of text, misplaced passages, a duplicated set phrase, the word class and duplicated link targets): 20 in 20 articles
- Example sentences of our own, added where a sense had no example: 450 in 271 articles. Each is marked with a small raised "+", so it is never taken for Bokmålsordboka's.

Each corrected article says so at its foot, with a link to Bokmålsordboka's article on ordbokene.no. Any mistakes our changes introduce are ours. Every page credits Bokmålsordboka in its footer, with a link to ordbokene.no.

## Hear the words

About 200 hours of Norwegian audio: every headword, every example sentence and every definition line, and the inflection tables of the core vocabulary, of every irregular word and of every adjective, read by Ida, [Amazon Polly's](https://aws.amazon.com/polly/) synthetic Norwegian voice. You may reuse the recordings on the same terms as the text, CC BY 4.0: credit the recordings to Ordpar (ordpar.no), and the words they read as you would the text itself.

## Search

Word frequencies for search suggestions: N-grams from the National Library of Norway 2026, [Språkbanken](https://www.nb.no/sprakbanken/), National Library of Norway ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). The site ships only a coarse frequency band per headword, never the list.

## Thanks

The articles we translated first were chosen from [The original Norwegian Kelly list](https://www.hf.uio.no/iln/english/about/organisation/text-laboratory/services/kelly.html), a list of the core words for language learners from the Text Laboratory at the University of Oslo (CC BY-SA 4.0). Thank you to the Text Laboratory for the list, and for agreeing that a dictionary built on its selection is not an adaptation of it.

The same list, blended with how often each word is used in film and TV subtitles ([Hermit Dave's FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0), sets the order of Ordpar's Anki decks, [*Ordpar: Norwegian Core Vocabulary*](https://ankiweb.net/shared/info/1906319472) and *6000 Most Frequent Norwegian Words* ([Part 1](https://ankiweb.net/shared/info/1989661164), [Part 2](https://ankiweb.net/shared/info/879167685)), whose cards show each word's Ordpar article. Because their word order comes from these two lists, the decks are licensed CC BY-SA 4.0, as the lists are; the dictionary itself stays under CC BY 4.0.

Thank you to the readers who tell us about mistakes in the articles or send us ideas: [Thanks to our readers](https://ordpar.no/thanks/) lists the fixes their reports have led to and the ideas we have taken up or plan to.

## Privacy

What the site sends, what it keeps and for how long, and what stays on your device: [Privacy](https://ordpar.no/privacy/).

## Not affiliated

Ordpar is an independent project. It is not made, endorsed or checked by Språkrådet, the University of Bergen or ordbokene.no.

## The code

The code that builds the site, with its tests and technical docs, is published at [github.com/ordpar/ordpar](https://github.com/ordpar/ordpar) under the MIT-0 licence.

## No warranty

The dictionary is offered as it is, without warranties of any kind; see the licence's [disclaimer of warranties (section 5)](https://creativecommons.org/licenses/by/4.0/legalcode.en#s5).

## Contact

To report a mistake in an article, use the "Suggest a correction" button at its foot. Write to us at [post@ordpar.no](mailto:post@ordpar.no) about the Anki deck or anything else about Ordpar. If you would like the dictionary's data as files, the articles or the recordings, write to us there too.
