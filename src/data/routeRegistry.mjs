import { pmsVistaSubjectMeta } from './pmsVistaMeta.mjs'
import { cssVistaSubjectMeta } from './cssVistaMeta.mjs'

export const CANONICAL_ORIGIN = 'https://www.css-vista.com'

/**
 * Five INDEPENDENT policy dimensions describe every route. Collapsing any of
 * them into another is what previously produced both thin indexable pages and
 * blanket "authenticated means no advertising" behaviour.
 *
 *   access         who may reach the route: public | authenticated | admin
 *   contentQuality what the primary content actually is:
 *                    substantial  real, page-specific, crawlable content
 *                    legal        real policy/identity content
 *                    document     document access with limited prose
 *                    interactive  a tool whose value requires interaction
 *                    utility      a hub/chooser with little standalone prose
 *                    private      personal data
 *                    incomplete   not ready to be published to search
 *   indexable      whether search engines may index it (FAIL-CLOSED)
 *   sitemap        whether it belongs in the sitemap
 *   adMode         advertising eligibility: enabled | disabled | auto | manual
 *
 * `adMode` is deliberately NOT derived from `indexable`: a substantial public
 * page may be indexable and ad-free, while an indexable legal page carries no
 * advertising. Private, interactive, utility and incomplete surfaces fail
 * closed for Auto Ads so account controls, quizzes and thin chooser pages are
 * never unrestricted monetisation surfaces. A small audited set of overview
 * pages may opt into one `manual` bottom placement.
 */

export const CONTENT_QUALITY = /** @type {const} */ ([
  'substantial', 'legal', 'document', 'interactive', 'utility', 'private', 'incomplete',
])

/** Content classes whose pages can carry enough real content to be indexed. */
const INDEXABLE_CONTENT_QUALITY = new Set(['substantial', 'legal', 'document'])

function defineRoute({
  path,
  title,
  description,
  h1,
  access = 'public',
  contentQuality = 'incomplete',
  indexable,
  sitemap,
  adMode = 'auto',
  robots,
  match = 'exact',
  schemaType = 'WebPage',
  manualAdPlacement = false,
  placementType = 'pre-footer',
  minimumHeight = 0,
  intro,
  titleIsComplete = false,
}) {
  // Fail closed: a route is indexable only when it is public AND its content
  // class is one that can actually carry crawlable primary content.
  const resolvedIndexable = indexable ?? (access === 'public' && INDEXABLE_CONTENT_QUALITY.has(contentQuality))
  const resolvedSitemap = sitemap ?? (resolvedIndexable && match === 'exact')
  return {
    path,
    match,
    title: titleIsComplete ? title : `${title} | CSS Vista`,
    description,
    h1: h1 ?? title,
    intro: intro ?? description,
    access,
    contentQuality,
    indexable: resolvedIndexable,
    sitemap: resolvedSitemap,
    robots: robots ?? (resolvedIndexable ? 'index, follow' : 'noindex, follow'),
    schemaType,
    adMode,
    manualAdPlacement,
    placementType,
    minimumHeight,
  }
}

/**
 * A public page. The content class provides a conservative default, while an
 * individually reviewed useful interactive resource can explicitly opt into
 * indexing. Advertising remains an independent decision.
 */
const publicPage = (path, title, description, h1, options = {}) =>
  defineRoute({ path, title, description, h1, access: 'public', contentQuality: 'substantial', adMode: 'enabled', ...options })

/**
 * An authenticated page. It is never indexable and defaults to ad-disabled.
 * A route must explicitly opt into `manual` for one audited bottom placement;
 * authenticated routes can never inherit Auto Ads implicitly.
 */
const protectedPage = (path, title, description, options = {}) =>
  defineRoute({ path, title, description, access: 'authenticated', contentQuality: 'private', adMode: 'disabled', robots: 'noindex, follow', ...options })

/**
 * The authoritative inventory for metadata, prerendering, sitemap membership,
 * server routing and advertising eligibility. Unknown routes fail closed.
 */
export const ROUTE_REGISTRY = [
  publicPage('/', 'Free CSS, PMS and One-Paper Exam Preparation', 'CSS Vista is a free CSS, PMS and one-paper competitive exam preparation platform in Pakistan with MCQs, past papers, notes, current affairs and study tools.', 'CSS Vista', { titleIsComplete: true, contentQuality: 'substantial', adMode: 'enabled', title: 'CSS Vista | Free CSS, PMS & One-Paper Preparation Platform', minimumHeight: 0, schemaType: 'WebSite' }),
  publicPage('/100-million-trees', '100 Million Trees for Punjab — Plant, Report & Track', 'Join the Esar ul Ebad Welfare Foundation and CSS Vista planting campaign. Register, report nursery saplings and seeds, explore reviewed city-level progress and public leaderboards.', '100 Million Trees for Punjab', { contentQuality: 'interactive', adMode: 'disabled', indexable: false, sitemap: false, minimumHeight: 0 }),
  publicPage('/gsa-tutor', 'GSA Tutor — Interactive General Science Course', 'Choose a General Science course duration and learn all 28 chapters through guided lessons, revision and topic practice.', 'GSA Tutor', { contentQuality: 'interactive', adMode: 'disabled', indexable: false, sitemap: false }),
  publicPage('/css-vista', 'CSS Vista — All 45 Optional Subjects and Topic-Wise Study Guides', 'Browse all CSS optional papers, authentic FPSC syllabus sections, chapter-level notes commands and day-by-day study planning.', 'CSS optional subjects, organized for daily study', { adMode: 'disabled', schemaType: 'CollectionPage' }),
  publicPage('/css-vista/syllabus/:subject', 'CSS Optional Subject Syllabus', 'Browse a source-backed CSS optional subject syllabus.', 'CSS optional subject syllabus', { match: 'pattern', indexable: false, sitemap: false, adMode: 'disabled' }),
  ...cssVistaSubjectMeta.map(paper => publicPage('/css-vista/syllabus/' + paper.slug, 'CSS ' + paper.title + ' Optional Syllabus and Notes Commands', 'Read FPSC CSS ' + paper.title + ' syllabus sections in order and copy individual study-unit notes commands with daily planner links.', paper.title + ' — syllabus and preparation commands', { adMode: 'disabled', schemaType: 'LearningResource', ...(!paper.hasText ? {indexable:false,sitemap:false,contentQuality:'incomplete'} : {}) })),
  publicPage('/pms-vista', 'PMS Vista — Free PMS Punjab Preparation & Updated Syllabus', 'Free PMS preparation in Punjab with the revised PPSC syllabus, Mental Ability and Reasoning Test guidebook, subject priorities, theme-based essays and daily study planner.', 'Free PMS preparation in Punjab — PMS Vista', { adMode: 'disabled', schemaType: 'CollectionPage' }),
  // The dynamic client router requires its own fail-closed pattern policy.
  // Exact source-backed subject routes above/below it remain independently indexable.
  publicPage('/pms-vista/syllabus/:subject', 'PMS Subject Syllabus', 'Browse a verified PMS Vista subject syllabus entry.', 'PMS subject syllabus', { match: 'pattern', indexable: false, sitemap: false, adMode: 'disabled' }),
  ...pmsVistaSubjectMeta.map(subject => publicPage('/pms-vista/syllabus/' + subject.id, 'PMS ' + subject.title + ' Syllabus — Free PMS Preparation', 'Read the updated Punjab PMS ' + subject.title + ' syllabus free on PMS Vista, with original topic headings, PPSC subject sections and a personalized study planner.', 'PMS ' + subject.title + ' syllabus — free study guide', { adMode: 'disabled', schemaType: 'LearningResource' })),
  publicPage('/pms-vista/syllabus/compulsory-mental-ability-and-reasoning-test', 'PMS Mental Ability and Reasoning Test Guidebook — PPSC', 'Read all four areas of PPSC’s Mental Ability and Reasoning Test guidebook: logical reasoning, numerical processing, verbal comprehension and decision making.', 'PMS Mental Ability and Reasoning Test — official guidebook outline', { adMode: 'disabled', schemaType: 'LearningResource' }),
  publicPage('/start-css', 'How to Start CSS Preparation', 'A practical guide to CSS eligibility, examination stages, subject selection and an effective preparation roadmap.', 'How to start CSS preparation', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/subjects/compulsory', 'CSS Compulsory Subjects', 'Explore the compulsory CSS subjects, syllabus coverage and study resources for the written examination.', 'CSS compulsory subjects', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/subjects/compulsory/essay', 'CSS English Essay', 'Study the CSS English Essay syllabus, preparation approach and relevant learning resources.', 'CSS English Essay', { contentQuality: 'substantial', adMode: 'enabled' }),
  protectedPage('/subjects/compulsory/precis-composition', 'CSS Vista Preci Mentor', 'Free handbook-based Précis learning with writing practice.'),
  publicPage('/subjects/compulsory/general-science-ability', 'CSS General Science and Ability', 'Study the CSS General Science and Ability syllabus, topics and preparation resources.', 'CSS General Science and Ability', { contentQuality: 'substantial', adMode: 'enabled' }),
  // Free subject guide; retain the existing search and advertising exclusions.
  publicPage('/subjects/compulsory/current-affairs', 'CSS Current Affairs', 'Study the CSS Current Affairs syllabus, paper structure and preparation resources for free.', 'Current Affairs', { contentQuality: 'substantial', indexable: false, sitemap: false, adMode: 'disabled' }),
  publicPage('/subjects/compulsory/pakistan-affairs', 'CSS Pakistan Affairs', 'Study the CSS Pakistan Affairs syllabus, historical themes and contemporary issues.', 'CSS Pakistan Affairs', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/subjects/compulsory/islamic-studies', 'CSS Islamic Studies', 'Study the CSS Islamic Studies syllabus, core themes and preparation resources.', 'CSS Islamic Studies', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/subjects/optional', 'CSS Optional Subjects', 'Browse CSS optional subjects and subject-selection information organised by FPSC groups.', 'CSS optional subjects', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/subjects/selector', 'CSS Subject Selection Tool', 'Compare CSS optional subjects by FPSC group and use the interactive selection tool to build a valid subject combination.', 'CSS subject selection tool', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/notes', 'CSS Notes by Sir Ali Hassan Sargana', 'Browse notes topics and complimentary samples for Current Affairs, Pakistan Affairs, Political Science and Criminology. Inquire about complete subject packages.' , 'CSS notes by Sir Ali Hassan Sargana', { contentQuality: 'substantial', adMode: 'enabled' }),
  protectedPage('/notes/view/:productId/:documentId', 'CSS Notes Viewer', 'View an authorised CSS notes sample.', { match: 'pattern' }),
  publicPage('/past-papers', 'CSS Past Papers 2016–2026', 'Browse CSS past papers from 2016 to 2026 by year and subject, with downloadable FPSC paper PDFs plus related PMS, PPSC and MPT archives.', 'CSS past papers 2016–2026', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/past-papers/:exam/:year', 'Past Papers by Year', 'Browse the available past-paper collection for this examination and year.', 'Past papers by year', { contentQuality: 'substantial', adMode: 'enabled', match: 'pattern' }),
  publicPage('/past-papers/view/:id', 'Past Paper PDF Viewer', 'View and download an available past-paper PDF from the CSS Vista archive.', 'Past paper PDF viewer', { contentQuality: 'document', adMode: 'disabled', match: 'pattern', minimumHeight: 0, schemaType: 'DigitalDocument' }),
  publicPage('/css-past-paper-mcqs', 'CSS Past Paper MCQs', 'Practise CSS past-paper MCQs with sourced answers, filter by subject and year, and review your score alongside the answer sources.', 'CSS Past Paper MCQs', { contentQuality: 'interactive', adMode: 'disabled', indexable: false, sitemap: false, minimumHeight: 0 }),
  publicPage('/css-mcqs/past-papers', 'Past-paper MCQ practice', 'Practise CSS past-paper MCQs with sourced answers, filter by subject and year, and review your score alongside the answer sources.', 'CSS past-paper MCQ practice', { contentQuality: 'interactive', adMode: 'disabled', indexable: false, sitemap: false, minimumHeight: 0 }),
  publicPage('/css-mcqs', 'CSS Subject MCQs', 'Browse and practise compulsory and optional CSS subject MCQ banks with topic filters, answer review, bookmarks and progress tracking.', 'CSS subject MCQ banks', { contentQuality: 'utility', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/study-material/essay-themes', 'Essay Themes 2027 Research Roadmap', 'Track your research progress across the twenty-five priority CSS essay themes.'),
  protectedPage('/study-material/essay-themes/:slug', 'Essay Theme Research Roadmap', 'Work through one essay theme stage by stage and tick each research direction as you complete it.', { match: 'pattern' }),
  // The study-material section root, so the parent URL resolves rather than
  // 404ing when a student truncates a deeper link.
  publicPage('/resources', 'Research and Data Library', 'One-click links to daily newspaper reading, Pakistan statistics, international datasets, criminology journals and policy research.', 'Research and Data Library', { contentQuality: 'utility', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/study-material', 'CSS Study Material — Islamic Studies References and Essay Themes', 'Explore the bilingual Islamic Studies reference bank and follow the essay theme research roadmap.', 'CSS study material', { contentQuality: 'substantial', adMode: 'enabled' }),
  // Topic-wise optional-subject notes. Real study content, so indexable.
  publicPage('/study-material/optional', 'CSS Optional Subject Notes (All 7 Groups)', 'Topic-wise CSS optional subject notes across all seven FPSC groups, organised by group, subject and topic.', 'CSS optional subject notes', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/study-material/optional/:subject', 'CSS Optional Subject Notes', 'Topic-wise study notes for this CSS optional subject, following the FPSC syllabus.', 'CSS optional subject notes', { contentQuality: 'substantial', adMode: 'enabled', match: 'pattern' }),
  publicPage('/study-material/optional/:subject/:topic', 'CSS Optional Subject Topic Notes', 'Detailed study notes for this CSS optional subject topic, following the FPSC syllabus.', 'CSS optional subject topic notes', { contentQuality: 'substantial', adMode: 'enabled', match: 'pattern' }),
  // Public study material. Real, source-checked, bilingual content, so the
  // chapter and topic pages are indexable on their own merits.
  publicPage('/study-material/islamic-studies', 'CSS Islamic Studies Reference Bank (English & Urdu)', 'Browse source-checked Islamic Studies references for all seven CSS chapters, with Arabic source passages and parallel English and Urdu.', 'CSS Islamic Studies reference bank', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/study-material/islamic-studies/:chapter', 'Islamic Studies Chapter References', 'Browse the topics and source-checked references for this CSS Islamic Studies chapter in English and Urdu.', 'Islamic Studies chapter references', { contentQuality: 'substantial', adMode: 'enabled', match: 'pattern' }),
  publicPage('/study-material/islamic-studies/:chapter/:topic', 'Islamic Studies Topic References', 'Source-checked Qur\'anic, Hadith and scholarly references for this CSS Islamic Studies topic, with Arabic passages and parallel English and Urdu.', 'Islamic Studies topic references', { contentQuality: 'substantial', adMode: 'enabled', match: 'pattern' }),
  publicPage('/essay', 'CSS Essay Preparation', 'Learn CSS English Essay through structured skill guides, theme-wise preparation, practice topics, thesis and outline guidance, and self-assessment.', 'CSS English Essay preparation', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/mpt', 'CSS MPT Preparation — Temporarily Unavailable', 'MPT mocks and the MPT preparation plan are hibernated.', { contentQuality: 'incomplete', indexable: false, sitemap: false, robots: 'noindex, nofollow', adMode: 'disabled' }),
  protectedPage('/mpt/bank/:bankId', 'MPT Question Bank', 'Interactive CSS MPT question-bank practice.', { match: 'pattern' }),
  protectedPage('/current-affairs', 'CSS Current Affairs — Pro', 'Current Affairs issue files, MCQs and magazines for active CSS Vista Pro members.', { h1: 'Current Affairs' }),
  publicPage('/vistagram', 'CSS Vistagram — Concepts, Articles and Explainers', 'Explore the public CSS Vistagram learning feed with concepts, articles, explainers, data, case studies and exam-relevant ideas.', 'CSS Vistagram', { contentQuality: 'utility', adMode: 'disabled' }),
  publicPage('/vistagram/:slug', 'CSS Vistagram Article', 'Read a complete CSS Vistagram concept, article or explainer with sources and related learning material.', 'CSS Vistagram article', { contentQuality: 'utility', adMode: 'disabled', match: 'pattern', schemaType: 'Article' }),
  publicPage('/answer-writing', 'Answer-Writing Practice', 'Practise timed competitive-examination answers with an outline, structured sections, word count, local saving and a self-assessment rubric.', 'Answer-writing practice', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/test-series', 'Customized Test Series', 'Build a personalised written-test schedule, divide selected syllabi across tests, review checked-paper samples and prepare a printable plan.', 'Customized written test series', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/lucky-draw', 'Lucky Draw & Name Picker', 'A privately controlled account-based giveaway that is visible only when the CSS Vista owner publishes it.', 'Lucky Draw & Name Picker', { contentQuality: 'private', indexable: false, sitemap: false, robots: 'noindex, nofollow', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/study-tools', 'CSS Study Tools', 'Use planners, timers, trackers, revision organisers and preparation utilities designed for focused daily competitive-examination study.', 'CSS study tools', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/css-eligibility-calculator', 'CSS Age & Attempts Calculator', 'Check FPSC age eligibility, the final age-eligible examination year, written chances remaining and the maximum attempts that can still fit within the age window.', 'CSS age and attempts calculator', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/photo-compressor', 'Photo Compressor', 'Interactive photo-compression utility.'),
  publicPage('/games', 'Interactive Practice', 'Use academic matching activities and interactive practice tools for quick revision and recall.', 'Interactive academic practice', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/psych-viva', 'CSS Psychological Assessment and Viva Guidance', 'Prepare for the CSS psychological assessment and viva with structured guidance and resources.', 'CSS psychological assessment and viva guidance', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/fpsc-updates', 'FPSC Updates and CSS Results', 'Read important FPSC notices, CSS examination updates and result information.', 'FPSC updates and CSS results', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/mentors', 'About CSS Vista and Its Mentors', 'Learn about CSS Vista and the mentors behind its free competitive-examination preparation resources.', 'About CSS Vista', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/services', 'CSS Occupational Groups and Services', 'Explore CSS occupational groups, service profiles and career information.', 'CSS occupational groups and services', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/analysis', 'CSS Exam Analysis', 'Read examination-focused analysis and preparation insights for CSS aspirants.', 'CSS exam analysis', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/grammar-vocabulary', 'Grammar and Vocabulary Practice', 'Study source-backed vocabulary, commonly confused words, phrasal verbs, idioms, substitutions, grammar lessons, quizzes and a daily challenge.', 'Grammar and vocabulary practice', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/dashboard', 'Student Dashboard', 'Private CSS Vista study dashboard.'),
  protectedPage('/daily-challenge', 'Daily Challenge', 'Interactive daily question challenge.'),
  publicPage('/gk', 'General Knowledge and PMS Preparation', 'Explore general-knowledge subject banks, reference material and PMS mock information.', 'General knowledge preparation', { contentQuality: 'utility', adMode: 'disabled' }),
  publicPage('/one-liner-gk', 'One-Liner GK', 'Browse searchable general-knowledge fact cards organised by subject and topic for quick revision.', 'one-liner GK questions', { contentQuality: 'utility', adMode: 'disabled' }),
  publicPage('/language-grammar', 'Urdu and English Grammar Resources', 'Browse Urdu and English grammar reference material for competitive examinations.', 'Urdu and English grammar resources', { contentQuality: 'utility', adMode: 'disabled' }),
  // Public guest lessons and worked practice are useful main content. The
  // production prerender renders the same course; saved progress stays private.
  publicPage('/grammar-course', 'English Grammar Master Course', 'Study English grammar through a 30-day path with foundational and advanced explanations, a permanent reference library, varied practice and continuing revision.', 'English grammar master course', { contentQuality: 'interactive', indexable: true, adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/lectures', 'Free CSS Lectures', 'The CSS Vista lecture library is still in preparation and is not yet an indexable content resource.'),
  publicPage('/handwritten-notes', 'CSS Handwritten Notes', 'Browse information about CSS handwritten notes and authorised study resources.', 'CSS handwritten notes', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/study-planner', 'Study Planner', 'Private interactive study planner.'),
  protectedPage('/answer-evaluation', 'Answer Evaluation', 'Private answer-evaluation request workflow.'),
  protectedPage('/live-theme-demos', 'Theme Preview', 'Development theme preview.', { robots: 'noindex, nofollow' }),
  publicPage('/fpsc-syllabus', 'FPSC CSS Syllabus and Topic Planner', 'Browse the official CSS syllabus by subject and organise topic-wise preparation.', 'FPSC CSS syllabus', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage('/css-past-paper-analysis', 'CSS Past Paper Analysis', 'Explore topic-wise CSS past-paper trends mapped to the FPSC syllabus.', 'CSS past-paper analysis', { contentQuality: 'utility', adMode: 'disabled' }),
  publicPage('/gk/cat/:slug', 'GK Question Bank', 'Browse a complete general-knowledge category bank with searchable questions, topic filters and answer review.', 'General knowledge question bank', { contentQuality: 'substantial', adMode: 'disabled', match: 'pattern', minimumHeight: 0 }),
  protectedPage('/gk/quiz', 'GK Quiz', 'Active general-knowledge quiz and mock-test questions.'),
  protectedPage('/five-minute', 'Five-Minute GK Challenge', 'Timed general-knowledge practice.'),
  protectedPage('/mistakes', 'Mistake Notebook', 'Private saved-question review.'),
  publicPage('/answer-timer', 'Answer Timer', 'Use a structured answer-writing timer with timed alerts for competitive-examination practice.', 'Answer-writing timer', { contentQuality: 'interactive', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/checklists', 'Study Checklists', 'Private interactive study checklists.'),
  publicPage('/books', 'CSS Books by Sir Ali Hassan Sargana', 'Explore CSS preparation books and publication information by Sir Ali Hassan Sargana.', 'CSS preparation books', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/journal', 'VISTA Journal - Articles, Analysis and Perspectives', 'Read selected original writing, informed analysis and serious perspectives on Pakistan and the wider world.', 'VISTA Journal', { contentQuality: 'substantial', adMode: 'enabled' }),
  publicPage("/journal/opinion-ali-hassan", "When the Pacific Breathes Fire, Pakistan Burns", "Read When the Pacific Breathes Fire, Pakistan Burns by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "When the Pacific Breathes Fire, Pakistan Burns", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage("/journal/opinion-eid-eve-chaman-phatak", "When Eid Turns to Ash - the Chaman Phatak Bombing", "Read When Eid Turns to Ash - the Chaman Phatak Bombing by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "When Eid Turns to Ash - the Chaman Phatak Bombing", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage("/journal/opinion-machines-at-war", "Machines at War: The AI Question Nobody in Islamabad Is Asking", "Read Machines at War: The AI Question Nobody in Islamabad Is Asking by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "Machines at War: The AI Question Nobody in Islamabad Is Asking", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage("/journal/opinion-power-without-peace", "Power Without Peace", "Read Power Without Peace by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "Power Without Peace", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage("/journal/opinion-the-next-48-hours", "The Next 48 Hours - Between Blockade and Bargain", "Read The Next 48 Hours - Between Blockade and Bargain by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "The Next 48 Hours - Between Blockade and Bargain", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage("/journal/opinion-harassers-calculus", "Why Harassers Dare - the Harasser’s Calculus", "Read Why Harassers Dare - the Harasser’s Calculus by Ali Hassan Sargana, with archived text, original page images and dated editorial clarifications.", "Why Harassers Dare - the Harasser’s Calculus", { contentQuality: 'substantial', adMode: 'disabled', schemaType: 'Article' }),
  publicPage('/daily-briefing', 'CSS Vista Current Affairs', 'Read public daily CSS Vista Current Affairs editions, with original sources, background, analysis and revision facts. No account is required.', 'Understand the day. Remember what matters.', { contentQuality: 'utility', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/daily-briefing/:storyId', 'CSS Vista Daily Development', 'Read an individual published current affairs development, its explanations, implications, facts and original sources.', 'Daily Current Affairs Analysis', { contentQuality: 'utility', adMode: 'disabled', match: 'pattern', schemaType: 'Article' }),
  protectedPage('/account/gsa-tutor', 'My GSA Tutor', 'Private GSA course timetable, lesson history, bookmarks and revision progress.', { robots: 'noindex, nofollow', adMode: 'disabled' }),
  protectedPage('/account/fitness-coach', 'Personal Fitness Coach', 'Private fitness targets, home-food meal planning, guided bodyweight exercise and progress.', { robots: 'noindex, nofollow', adMode: 'disabled' }),
  protectedPage('/account/dashboard', 'My CSS Vista', 'Your simple personal preparation home for tasks, Daily English, Current Affairs and progress.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/subjects', 'My Subjects', 'Your compulsory papers and saved optional subjects.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/practice', 'Practice', 'Available preparation and writing tools.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/directory', 'Feature Finder', 'Find preparation tools and resources.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/more', 'Your Workspace', 'Navigate all student workspace sections.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/plan', 'My Study Plan', 'Manage the existing study planner and settings.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/tasks', 'My Tasks', 'View, complete, import and manage your personal study schedule.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/progress', 'My Progress', 'View syllabus, MCQ, mock, revision and study progress.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/english', 'Daily English', 'Complete your daily vocabulary, idioms and pairs of words.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/resources', 'My Vista Resources', 'Free book downloads for students with a 100% complete profile.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/expression', 'English Expression Lab', 'Your private sentence and paragraph writing, feedback and revisions.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/precis', 'CSS Vista Preci Mentor', 'Free handbook-based Précis lessons, typed writing checks and saved revisions.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/handwriting', 'Handwritten Paragraph', 'Your private handwritten paragraph and confirmed writing history.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/ask-vista', 'Ask VISTA', 'Private source-bound conceptual help and owned learning conversations.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/answer-performance', 'My Answer Performance', 'Private student-entered human mentor marks, writing history and revision evidence.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/preparation', 'My Preparation', 'Your account-owned preparation attempts and saved writing.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/ai-usage', 'My Progress', 'Continue to your learning progress.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/membership', 'Account Settings', 'Continue to your free account settings.', { adMode: 'disabled', robots: 'noindex, nofollow' }),
  protectedPage('/account/argumentation', 'Argumentation Skills Builder', 'Your private guided claim, reasoning, evidence and revision workspace.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/analytical-skills', 'Analytical Skills Builder', 'Private guided mechanisms, alternatives, evidence and conclusions.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/essay-builder', 'Essay Themes Builder', 'Private theme-bound brainstorming, thesis, arguments, outline and independent writing.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/general-ability', 'Practice', 'Continue to free subject practice.', { h1: 'Practice', robots: 'noindex, nofollow' }),
  protectedPage('/account/library', 'My Library', 'Open saved items, factbook, archives and personal study material.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/revision', 'Revision', 'Reopen saved learning material and your existing revision notebooks.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/notes', 'My Notes', 'Your private notes, study folders and synchronized notebook.', { robots: 'noindex, nofollow', adMode: 'disabled' }),
  protectedPage('/account/vistagram', 'My CSS Vistagram', 'Your private Vistagram saves, collections, reading history, followed topics and notes.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/current-affairs', 'Current Affairs', 'Your protected CSS Vista Current Affairs daily edition.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/current-affairs/archive', 'Current Affairs Archive', 'Browse protected Current Affairs editions by date and topic.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/current-affairs/:storyId', 'Current Affairs Analysis', 'Read a sourced current affairs development.', { match: 'pattern', robots: 'noindex, nofollow' }),
  // MPT examination portal (docs/mpt/DECISIONS.md D-08). Private, never indexed or
  // prerendered. Transactions, the roll-number gate, the exam and results carry
  // no advertising; the overview, history and performance are account content.
  protectedPage('/account/mpt', 'My MPT Mocks', 'Apply for MPT Mocks, receive your Roll Number and track official results.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/history', 'My MPT History', 'Your MPT Mock applications, Roll Numbers and results.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/performance', 'My MPT Performance', 'Performance across your completed MPT Mocks.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/mistakes', 'My MPT Wrong Answers', 'Questions you answered incorrectly in completed MPT Mocks, with the correct answers.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/question-bank', 'Previous MPT Question Bank', 'Review questions from all completed official MPT Mocks.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/question-bank/:mock', 'Previous MPT Question Bank', 'Review a completed official MPT Mock paper.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/apply/:mock', 'Apply for MPT Mock', 'Reserve an MPT Mock slot.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/applications/:code', 'MPT Mock Application', 'Your MPT Mock application and Roll Number.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/entrance/:mock', 'MPT Mock Candidate Verification', 'Verify your Roll Number to enter the MPT Mock.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/exam/:mock', 'MPT Mock Examination', 'Active MPT Mock examination.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/mpt/results/:code', 'MPT Mock Result', 'Your MPT Mock result.', { match: 'pattern', robots: 'noindex, nofollow' }),
  protectedPage('/account/factbook', 'Daily Factbook', 'Revise the facts and statistics from daily developments.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/saved', 'My Saved Items', 'Your private saved reading.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/search', 'Search My Library', 'Search your protected Current Affairs and saved material.', { robots: 'noindex, nofollow' }),
  protectedPage('/account/settings', 'Profile & Settings', 'Manage your profile, preferences and account.', { robots: 'noindex, nofollow' }),
  // Account management, personal navigation, records and focused practice
  // remain ad-free independently of their noindex/access policy. An account
  // login alone is not evidence of substantial publisher content.
  protectedPage('/account', 'CSS Vista Account', 'Sign in, register or manage a CSS Vista account.', { robots: 'noindex, nofollow' }),
  protectedPage('/factbook', 'My Factbook', 'Private personal knowledge library.'),
  publicPage('/consultation', 'One-to-One CSS Consultation', 'Learn about one-to-one CSS consultation, preparation guidance and booking information.', 'One-to-one CSS consultation', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0 }),
  protectedPage('/exam-intelligence', 'Vista Exam Intelligence', 'Private examination-planning and performance dashboard.'),
  publicPage('/css-2026-written-result', 'CSS 2026 Written Result - Qualified Candidates List', 'View and download the CSS Competitive Examination 2026 written result and qualified-candidate list.', 'CSS 2026 written result', { contentQuality: 'substantial', adMode: 'disabled', minimumHeight: 0, schemaType: 'NewsArticle' }),
  publicPage('/legal', 'Legal & Trust Centre', 'Access CSS Vista privacy, cookie, terms, copyright, editorial, identity and contact information.', 'Legal & Trust Centre', { contentQuality: 'utility', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/privacy-policy', 'Privacy Policy', 'Read how CSS Vista handles account information, study progress, security data, browser storage, advertising and service providers.', 'Privacy Policy', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/cookie-policy', 'Cookie Policy', 'Read about the cookies, local storage, session storage and advertising technologies used by CSS Vista.', 'Cookie Policy', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/terms-and-conditions', 'Terms & Conditions', 'Read the terms governing use of CSS Vista educational resources, accounts, study tools and public content.', 'Terms & Conditions', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/disclaimer', 'Disclaimer', 'Read CSS Vista\'s independent educational disclaimer and guidance on verifying official examination information.', 'Disclaimer', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/copyright', 'Copyright Policy', 'Read how CSS Vista distinguishes its original material from official, public and third-party works.', 'Copyright & Intellectual Property', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/editorial-policy', 'Editorial & Corrections Policy', 'Read CSS Vista standards for accuracy, sourcing, updates, corrections and official examination information.', 'Editorial & Corrections Policy', { contentQuality: 'legal', adMode: 'disabled', minimumHeight: 0 }),
  publicPage('/about', 'About CSS Vista', 'Learn what CSS Vista is, what it provides and its independent educational mission for competitive-examination preparation.', 'About CSS Vista', { titleIsComplete: true, contentQuality: 'legal', adMode: 'disabled', title: 'About CSS Vista' }),
  publicPage('/contact', 'Contact CSS Vista', 'Use CSS Vista verified public channels for general enquiries, technical issues, corrections, privacy and copyright concerns.', 'Contact CSS Vista', { titleIsComplete: true, contentQuality: 'legal', adMode: 'disabled', title: 'Contact CSS Vista', minimumHeight: 0 }),
  protectedPage('/sadiaali', 'Administration', 'Private administration area.', { access: 'admin', robots: 'noindex, nofollow' }),
  protectedPage('/sadiaali/login', 'Administration Sign In', 'Private administration sign-in page.', { access: 'admin', robots: 'noindex, nofollow' }),
]

export function normalizeRoutePath(pathname) {
  const path = String(pathname || '/').split(/[?#]/, 1)[0] || '/'
  return path === '/' ? '/' : (path.replace(/\/+$/, '') || '/')
}

function matches(pathname, route) {
  if (route.match === 'exact') return pathname === route.path
  if (route.match === 'prefix') return pathname === route.path || pathname.startsWith(`${route.path}/`)
  const parts = pathname.split('/').filter(Boolean)
  const patterns = route.path.split('/').filter(Boolean)
  return parts.length === patterns.length && patterns.every((part, index) => part.startsWith(':') || part === parts[index])
}

export function findRouteDefinition(pathname) {
  const normalized = normalizeRoutePath(pathname)
  return ROUTE_REGISTRY
    .filter((route) => matches(normalized, route))
    .sort((left, right) => {
      if (left.match === 'exact' && right.match !== 'exact') return -1
      if (right.match === 'exact' && left.match !== 'exact') return 1
      const leftLiterals = left.path.split('/').filter((part) => part && !part.startsWith(':')).length
      const rightLiterals = right.path.split('/').filter((part) => part && !part.startsWith(':')).length
      return rightLiterals - leftLiterals
    })[0] || null
}

export function canonicalForPath(pathname) {
  return `${CANONICAL_ORIGIN}${normalizeRoutePath(pathname) === '/' ? '/' : normalizeRoutePath(pathname)}`
}

/**
 * The single authoritative redirect table. Server rewrite rules, the client
 * router and the link audit all read it, so an old URL can never be silently
 * destroyed or left pointing at a route that no longer exists.
 */
export const ROUTE_REDIRECTS = [
  { from: '/privacy', to: '/privacy-policy', status: 301, reason: 'Retired generic privacy URL consolidated on the published policy.' },
  { from: '/opinions', to: '/journal', status: 301, reason: 'Opinions was replaced by the canonical VISTA Journal publication.' },
  { from: '/admin', to: '/sadiaali', status: 301, reason: 'Administration area moved off the guessable /admin path.' },
  { from: '/admin/login', to: '/sadiaali/login', status: 301, reason: 'Administration sign-in moved off the guessable /admin path.' },
]

export function findRedirect(pathname) {
  const normalized = normalizeRoutePath(pathname)
  return ROUTE_REDIRECTS.find((redirect) => redirect.from === normalized) || null
}

/**
 * The complete policy for a path, with every dimension resolved. Unknown paths
 * fail closed on all five dimensions.
 */
export function getRoutePolicy(pathname) {
  const route = findRouteDefinition(pathname)
  if (!route) {
    return {
      path: normalizeRoutePath(pathname),
      known: false,
      access: 'public',
      contentQuality: 'incomplete',
      indexable: false,
      sitemap: false,
      adMode: 'disabled',
      robots: 'noindex, nofollow',
      canonical: null,
    }
  }
  return {
    path: normalizeRoutePath(pathname),
    known: true,
    access: route.access,
    contentQuality: route.contentQuality,
    indexable: route.indexable,
    sitemap: route.sitemap,
    adMode: route.adMode,
    robots: route.robots,
    canonical: canonicalForPath(pathname),
  }
}

export const INDEXABLE_STATIC_ROUTES = ROUTE_REGISTRY.filter((route) => route.indexable && route.match === 'exact')

/** Routes that must stay reachable even though they are deliberately not indexed. */
export const FUNCTIONAL_NOINDEX_ROUTES = ROUTE_REGISTRY.filter((route) => !route.indexable && route.match === 'exact')
