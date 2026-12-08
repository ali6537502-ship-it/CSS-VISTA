# CSS Vista — free CSS and PMS exam preparation

Design proposal · 5 December 2026 · Preparation workspaces and application routes rechecked locally on 8 December 2026.

CSS Vista helps candidates prepare for Pakistan’s CSS and PMS examinations. Its strengths are subject notes, grammar and writing courses, past papers, practice questions, mentor guidance and personal study records. The interface should make these strengths easy to find without requiring candidates to understand the internal feature names.

## What the repository and baseline show

The final inventory contains 144 route declarations and 25 significant interaction families. A crowded public header, moving notices, a second navigation layer and floating shortcuts compete with reading. The account has two different presentations, selected by a server preview flag. Its prominent “continue” action opens the timetable even when a learner was reading a particular lesson. Saved material is scattered between several tools. Notes, consultations and test series still contain purchase or fee language despite the earlier free-learning conversion.

The redesign makes all learner-facing offerings free, including guidance requests and available notes. Historical records remain intact. Unpublished source material does not become published merely because fees are removed. No new payment or paid API is introduced.

## Recommended structure

```mermaid
flowchart TD
  Home[Public home: understand CSS Vista] --> Learn[Subjects and courses]
  Home --> Practice[MCQs and writing]
  Home --> Resources[Papers and books]
  Home --> Guidance[Exam guidance and mentors]
  Home --> Account[Free learner account]
  Account --> Study[Study home: start or resume]
  Study --> Lesson[Learning item: read, check, save]
  Account --> Plan[Study plan]
  Account --> Revision[Revision: saved material and existing notebooks]
  Account --> Progress[Progress and previous work]
  Account --> Settings[Profile, security and sync]
  Lesson --> Revision
```

| Existing destination / feature | Recommended place | Reason |
|---|---|---|
| Two account variants | One learner workspace | The same account should have the same navigation on every visit. |
| Account dashboard and generic continue card | Study home with a saved lesson link | Resume actual activity; a new account gets an existing beginner lesson. |
| Library, saved reading, saved MCQs and grammar notes | Revision hub, with original specialist notebooks linked | One place to begin revision without discarding existing saves. |
| Timetable, syllabus and daily tasks | Study plan | Planning stays available without displacing learning. |
| Original homepage feature grid and mentor cards | Open homepage directory, named starting points and mentor services | Keep the breadth visible and make individual tools easy to recognise. |
| Profile, sync, security and reset | Settings | Administration should not dominate study home. |
| Notes sales, fee calculators, paid consultations | Free resources and free guidance requests | Honor the owner’s all-free direction; retain truthful availability. |
| Existing deep links and administrator tools | Retained routes and role-specific workspace | Preserve integrations, bookmarks and authorization. |

## Illustrated direction

These initial layout mockups show the proposed hierarchy. The implemented palette and navigation below reflect the subsequent design review. Text and lesson topics come from existing platform content. The learner name and progress are illustrative fixtures.

![Design mockup — signed-in study home](images/mockup-account-desktop.png)

![Design mockup — Political Science learning screen](images/mockup-learning-desktop.png)

The account has one dominant action, a modest study-plan panel, and a short revision list. The learning screen reserves most of its width for readable text, with clear subject context and a compact save action. The final resume panel resembles a bound book with a ribbon at the learner’s place. The topic header gives its position within the subject.

### Final illustration and homepage choices

The homepage uses the original catalogue from the repository. The opening search and illustration lead directly to **All CSS Vista features**. Six starting points name their content, including CSS optional subject guides, the Punjab PMS syllabus, grammar, subject MCQs and General Knowledge quizzes, and past paper analysis. Three mentor cards put Miss Sadia Zahoor’s written test series and handwritten notes alongside Sir Ali Hassan Sargana’s library. The illustrated cover uses an Islamabad landmark and the mentors appear in their own photographs.

The homepage now uses the full desktop width. A navy section index follows the learner through the catalogue. At 1250 pixels and above, the right column offers the five-minute quiz and a book spotlight with working PDF and account-resource links. At 1024–1249 pixels the index sits beside the catalogue. Smaller screens give the catalogue the full width. The original sections retain their sequence.

A bold sans-serif title, lime actions and an angled crop of the Islamabad illustration define the opening screen. A cobalt timer card and photographs of published covers distinguish practice from reading. The spotlight uses the same files and access rules as the book library. [Wide-screen implementation](images/homepage-wide-desktop.png).

On desktop, each dropdown opens with the main resource followed by six related destinations. On phones the drawer opens the current resource group and gives the others a single row each. The feature picker opens a selected resource when the student presses the arrow.

The directory displays the 45 current default entries in four groups. All groups are open on desktop and phone. Administrators can add or hide catalogue cards. The published Vistagram preview, Punjab planting campaign, written result, planner summary, study history, learner account and tutorial each retain a direct entry. The planner summary uses the learner’s plan. Exam Intelligence and Lucky Draw retain their original sign-in and publication conditions.

The past paper finder links directly to CSS and PMS paper readers. A three-question sampler explains each answer, gives a score and allows a retry. The bookshelf shows three published covers and distinguishes public PDFs from free account access. [Full desktop homepage](images/homepage-full-desktop.png) · [Full phone homepage](images/homepage-full-mobile.png) · [Desktop feature directory](images/homepage-features-desktop.png) · [Phone feature directory](images/homepage-features-mobile.png).

The generic subject-notes browsing option has been removed from the home page, shared menus, feature directory, search fallback and empty revision states. Specific topic results, deep links and saved lessons still work. The legacy study-material index now introduces the Islamic Studies reference bank and essay theme roadmaps.

![Original illustration used on the implemented homepage](../../public/images/study-atlas/islamabad-paper-atlas-560.webp)

The illustration was created with ImageGen in text-to-image mode and encoded locally at 560 and 960 pixels wide (35 and 105 kB). The application serves these two static WebP files.

<details><summary>Illustration prompt</summary>

Wide landscape editorial illustration for the free CSS Vista exam preparation site, 3:2 composition. A crafted miniature paper theatre on a graduate's desk: a large open cream exercise book forms a landscape from whose center rises the distinctive white tented Faisal Mosque in Islamabad with its four slender minarets, behind it layered mint and violet Margalla Hills, a warm apricot sun. Foreground a graphite pencil and a curl of turquoise paper shaped like a river. Beautiful tactile slightly flecked paper, cut edges, subtle realistic contact shadows, refined art direction, bold indigo, periwinkle, teal and warm coral palette. One integrated scene with a deep inky violet sky stretching to all edges, front three-quarter camera angle, light from upper left. Large clean silhouette, visually interesting at small size. No lettering, no text, no logos, no UI, no border, no numbers.

</details>

## Design rules

| Element | Direction |
|---|---|
| Typography | Existing self-hosted Inter for UI; Georgia for major reading titles. Urdu retains the existing Noto Nastaliq font. No new font network dependency. |
| Reading | Approximately 65–75 characters per line, 17–18px body text, 1.8 line-height; tables scroll in their own container. |
| Color | Navy ink `#18233d`, violet actions `#5144d8`, mist background `#f6f7fc` and white reading surfaces. Coral marks planning, sky marks self-checks. A plum book cover and apricot ribbon identify the resume action. The public homepage uses navy, cobalt and lime alongside the local Islamabad artwork. |
| Spacing | 4px base; 12–16px control gaps; 24–32px sections; 48–64px between page regions. |
| Layout | 1200px public width; 224px desktop account rail; 760px reading column; stacked panels below 900px. |
| Navigation | Four public categories; account home, study plan, subjects, General Science course, saved material, progress, settings. A directory preserves less frequent tools. |
| Controls | Explicit verb labels, at least 44px primary touch targets, visible 3px focus outline, active states that do not rely only on color. |
| Feedback | Explain loading, empty, failed and saved states. Show synchronization truthfully. Save failures must not appear as success. |
| Motion | Small opacity/color transitions only; disable nonessential motion under reduced-motion preference. |

## Account data and free features

1. **Start or continue:** first-time learners can start the existing English Grammar course. Returning learners resume the latest valid learning route; older activity records provide a compatible fallback.
2. **Save for revision:** topic and lesson saves use the existing account-progress synchronization channel and account/reset partition. Dated removal records prevent old synced data from resurrecting deleted bookmarks.
3. **Quick self-checks:** reuse the existing authored grammar and GSA assessments with explanations. The repository already contains reliable assessment content, so a duplicate quiz bank is unnecessary.

No account, student history, mentor evaluation or deployment architecture is replaced. Existing server authentication, ownership checks and content publication controls remain authoritative.

## Before / after evidence

The public header names the contents of each menu. A student can open the English grammar course, mentor notes or past papers directly from the home page. The learner workspace keeps a single next activity at the top and places personal pins, saved topics and planning below it.

| Before | Implemented |
|---|---|
| ![Previous public entry](images/before-public-desktop.png) | ![Public homepage with study resources and mentor cards](images/after-public-desktop.png) |
| ![Previous account](images/before-account-preview-desktop.png) | ![Returning learner with saved activity](images/after-account-returning-desktop.png) |
| ![Previous Political Science reader](images/before-learning-desktop.png) | ![Political Science reader with revision controls](images/after-learning-desktop.png) |

The desktop and mobile learner shots use local accounts and native storage. Public before captures and performance probes use presentation fixtures. The new learner sees **Start grammar day 1**. The returning learner sees their saved activity title with **Resume this activity**.

| Experience | Desktop | Mobile |
|---|---|---|
| Public entry | [Home](images/after-public-desktop.png) | [Home](images/after-public-mobile.png) |
| Open resource dropdown | [Subjects and courses](images/after-navigation-desktop.png) | [Papers and books](images/after-navigation-mobile.png) |
| Empty account | [First lesson](images/after-account-new-desktop.png) | [First lesson](images/after-account-new-mobile.png) |
| Returning learner | [Resume](images/after-account-returning-desktop.png) | [Resume](images/after-account-returning-mobile.png) |
| Topic reader | [Political Science](images/after-learning-desktop.png) | [Political Science](images/after-learning-mobile.png) |
| Short grammar check | [Answer and explanation](images/after-selfcheck-desktop.png) | [Answer and explanation](images/after-selfcheck-mobile.png) |
| Revision | [Saved topics](images/after-revision-desktop.png) | [Personal notebook](images/after-notes-mobile.png) |

The [coverage inventory](coverage.md) identifies each router declaration, template, representative URL, tested interactions and remaining limits. See the [run guide](RUN.md) to review the native application.

## Implemented interior layouts

The homepage’s section index becomes a list of related destinations inside the application. On small screens, students can open that list beside Back. A subject course, practice bank, paper archive and guidance page each use a distinct header colour. The archive prioritises exam selection and search. The book library uses the three actual publication covers. Within the grammar course, the lesson navigation precedes account settings and backups. The answer-writing desk gives the main answer more space than the outline.

The learner home puts the saved activity title and its resume button together. A new learner gets a direct link to the first grammar lesson. The planner, notebook, saved topics, account access and owner controls use the same navigation hierarchy. The General Science studio also carries the design inside its embedded application.

| Implemented screen | Desktop | Mobile |
|---|---|---|
| Past paper archive | [Find a paper](images/interior-papers-desktop.png) | [Archive filters](images/interior-papers-mobile.png) |
| Book library | [Publication covers and downloads](images/interior-books-desktop.png) | [Book editions](images/interior-books-mobile.png) |
| Subject question bank | [Choose a subject](images/interior-questions-desktop.png) | [Subject filters](images/interior-questions-mobile.png) |
| Grammar | [Open a lesson](images/interior-grammar-desktop.png) | [Course navigation](images/interior-grammar-mobile.png) |
| Writing desk | [Outline and answer](images/interior-writing-desktop.png) | [Writing controls](images/interior-writing-mobile.png) |
| Planner | [Planner workspace](images/interior-planner-desktop.png) | [Today's agenda](images/interior-planner-mobile.png) |
| Sign-in | [Account access](images/interior-signin-desktop.png) | [Account form](images/interior-signin-mobile.png) |
| Administration | [Student directory](images/after-admin-desktop.png) | [Briefing validation](images/after-admin-mobile.png) |

![Implemented public book library with the original publication covers](images/interior-books-desktop.png)

## Local performance comparison

Chrome headless loaded the production build over loopback at 1440 × 1000 and 390 × 844, with reduced motion, blocked external requests, local account fixtures and no CPU or network throttling. Each cell shows the median across three navigations in one browser context. A zero LCP observation means the observer missed a paint and is excluded. Transfer is the sum of resource transfer sizes. The old account comparison uses its workspace-preview variant.

| Surface | Largest contentful paint, ms | Layout shift | Resources, kB | DOM elements |
|---|---:|---:|---:|---:|
| Public · 1440 px | 204 → 264 | 0.0000 → 0.0000 | 1069 → 1025 | 2212 → 1507 |
| Account · 1440 px | 496 → 168 | 0.0139 → 0.0000 | 1316 → 1111 | 768 → 488 |
| Learning · 1440 px | 480 → 444 | 0.0000 → 0.0000 | 1000 → 1078 | 1476 → 484 |
| Public · 390 px | 180 → 212 | 0.0000 → 0.0000 | 1044 → 1016 | 2212 → 1507 |
| Account · 390 px | 456 → 156 | 0.0000 → 0.0095 | 1317 → 1111 | 768 → 488 |
| Learning · 390 px | 504 → 408 | 0.0000 → 0.0000 | 1000 → 1068 | 1476 → 484 |

The homepage preloads its responsive illustration from the document head. Its median largest paint still took 60 ms longer on desktop and 32 ms longer on mobile than the original homepage. The learner home and reader painted sooner at both widths. The illustrated reader transferred an additional 68–78 kB in this uncompressed preview. These three-navigation samples include warm-cache loads and can vary between runs.

See the raw [before samples](checks/visual-before.json) and [after samples](checks/visual-after.json).

## My CSS Vista and interior headers

The account home opens Sentence foundations for an empty account. After a lesson visit it shows the saved activity title and resumes at that location. **My exam preparation** follows immediately. Its two entries open CSS Vista and Punjab PMS Vista, with the learner’s next scheduled session when available. Both guides also appear in the desktop sidebar and at the top of the mobile menu. The daily agenda links to the exam that owns each task. Saved material, pinned tools and the grammar self-check follow. On phones the Islamabad illustration takes a narrow strip above the lesson action.

**Implemented account home, returning learner**

![My CSS Vista with a saved Political Science lesson, today’s plan and revision shelf](images/after-account-returning-desktop.png)

[New learner, desktop](images/after-account-new-desktop.png) · [New learner, mobile](images/after-account-new-mobile.png) · [Returning learner, mobile](images/after-account-returning-mobile.png)

**Implemented CSS and Punjab PMS workspaces**

![Signed-in Punjab PMS chapter guide, exam switcher and study controls](images/preparation-pms-punjab-desktop.png)

[CSS Vista on desktop](images/preparation-css-desktop.png) · [CSS Vista on mobile](images/preparation-css-mobile.png) · [PMS Vista on mobile](images/preparation-pms-punjab-mobile.png) · [Mobile account menu](images/preparation-mobile-menu.png)

A learner marked a Punjabi syllabus chapter complete, scheduled its revision, synced the account and signed out. A new browser session restored both the chapter completion and the saved number of subjects per day. [Punjabi chapter on mobile](images/preparation-pms-chapter-revision-mobile.png)

Both guides support chapter timetables, completion and revision. CSS additionally opens saved preparation attempts with coverage, reading, reviews and history. Punjab PMS has its own papers, essay-theme preparation and daily agenda. The local exam-guide check generated and saved a 40-session Gender Studies plan, copied a Punjabi chapter’s notes command and scheduled a revision. The native account check followed a signed-out PMS deep link through login, changed the PMS routine, reloaded it and verified the CSS routine independently. [Guide checks](checks/vista-guide.log) · [Account entrance checks](checks/exam-entrances.json) · [CSS attempt checks](checks/native-planner.log)

## Free additions worth building next

| Priority | Proposed student experience | Existing material to reuse |
| --- | --- | --- |
| 1. Retry a weak chapter | After attempting a past-paper question, mark what went wrong. Schedule a second question from the same chapter, then compare both answers and mark the gap resolved. Start with one CSS subject with verified topic mappings. | The CSS past-paper topic index, saved answers, Mistake Notebook and revision scheduler. Add editorial mappings before extending it to Punjab PMS. |
| 2. Rehearse a written paper | Choose a published paper and answer its questions under a shared clock. Keep drafts across refresh, record time per question, then self-mark with the existing rubric. Send the weakest answer back to revision. | The paper archive, answer editor, timer and self-assessment criteria. The new unit of work is a whole paper with several answers. |
| 3. Build an essay evidence sheet | Save a fact from a published briefing with its source and date. Attach it to a specific claim in an essay outline, add a counterargument, and print the sheet for offline revision. | Published briefing sources, the essay-theme outline and native learner notes. Each card keeps its original attribution. |

These proposals can use the existing account storage and published content. None requires a paid API. The first would give students a concrete next step after they discover a weak topic.

**Implemented research library and readers**

![Research and data library with section navigation and source search](images/recheck-resources-desktop.png)

The journal links its sections underneath an original archive scan. Opinion pieces and Vistagram explainers group the title, context and reading details above the text. Bilingual reference pages keep the Urdu title and language controls together. During a quiz, the current question range, time and answer count share one compact panel. On phones it scrolls with the questions.

[Journal, desktop](images/recheck-journal-desktop.png) · [Bilingual reader, mobile](images/recheck-reference-mobile.png) · [Timed quiz, mobile](images/recheck-quiz-mobile.png)

[Daily English vocabulary, desktop](images/recheck-daily-english-desktop.png) · [General Science course, mobile](images/recheck-science-mobile.png)

## Verification results

The production build audited 1,682 application pages, 1,008 sitemap URLs and 67,941 internal links. TypeScript passed. ESLint reported the same four warnings as the baseline. All 466 tests in the aggregate suite passed, along with 16 focused redesign, note and consultation tests. See the [build](checks/after-build.log), [aggregate suite](checks/after-tests-all.log) and [focused tests](checks/after-redesign-unit.log).

The seven native automated accessibility scans across the public home, mobile resource dropdown, learner home and reader found zero violations in the selected WCAG A/AA rules. The responsive route sweep recorded no horizontal overflow or uncaught page errors. Native browser checks exercised signup, password reset with locally captured mail, saved learning state, account isolation, notes, planning, writing and owner controls. The [coverage inventory](coverage.md) identifies checks that only exercised rendering or error states, as well as the legacy planner browser harness and external delivery limits.


The [interior browser checks](checks/interiors.json) cover eleven public, learner and partner destinations at both widths, plus twelve accessibility scans of the archive, books, question bank, writing desk, sign-in and learner home. The mobile layout was corrected after saving an answer exposed a long title in attempt history. Archive query updates now allow the global search and navigation menus to stay open. The standalone science studio passed its three responsive lesson journeys and account isolation checks.

The [header audit](checks/headings.json) checked 20 page headers at both widths with a local learner session. It found no violations in the selected contrast, label and heading rules and exercised keyboard language selection and reduced-motion preferences. The native reader also reopened a published briefing through its public URL after refresh. The build now checks every essay roadmap deep link and the destinations for retired account sections.


## December 8 release verification

The homepage paper finder and the MCQs & writing menu now open CSS Past Paper MCQs. Learners can filter 225 papers across 37 subjects, answer 3,777 published questions, and review the source of each answer. The catalogue marks partial papers. Choices survive refresh in the same browser tab. Account-backed CSS and PMS study routines continue to sync separately.

![Implemented desktop paper catalogue with subject, year and paper-type filters](images/paper-catalogue-desktop.png)

![Implemented mobile Sociology answer review with score and answer source](images/paper-review-mobile.png)

The release sweep covered 146 route declarations, 25 major interaction families and 158 representative URLs at 1440 and 390 pixels. All 316 views fit the viewport without uncaught page errors. The practice browser suite answered every question in Sociology 2001, English 2026 and Pakistan Affairs 2024 and checked sources, scoring, refresh and restart. Six targeted accessibility scans covered the catalogue, question and answer review on both widths. [Coverage](coverage.md) · [Accessibility results](checks/paper-accessibility.json)

### Global search responsiveness

Three fresh unthrottled Chrome sessions per version and viewport used the same loopback production preview and synthetic API fixture. The first query was “grammar”. Timings include input and waiting for a visible result.

| Median elapsed | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | ---: | ---: | ---: | ---: |
| Open search | 348 ms | 69 ms | 348 ms | 48 ms |
| Type to first visible match | 830 ms | 105 ms | 819 ms | 98 ms |
| Second search, “science” | 327 ms | 224 ms | 327 ms | 221 ms |

The dialog now displays local matches while the full library loads. A browser regression test holds one remote bank open, changes the search, then verifies the final results and keyboard dismissal. These lab measurements describe search interactions. Production timing varies by device and network. [Timing samples](checks/search-timings.json) · [Regression test](../../tests/browser/search-progressive.mjs)
