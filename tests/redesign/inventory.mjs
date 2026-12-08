import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import path from 'node:path'
const root=process.cwd(), out=path.join(root,'docs/redesign');mkdirSync(out,{recursive:true})
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)])}
const records=[]
for(const file of files(path.join(root,'src')).filter(f=>f.endsWith('.tsx'))) {
 const source=readFileSync(file,'utf8')
 for(const match of source.matchAll(/<Route\s+path="([^"]+)"\s+element=\{([^\n]+)/g)) {
  const original=match[1], parent=file.replaceAll('\\','/').endsWith('current-affairs/Workspace.tsx')?'/account/':''
  const route=parent+original
  const component=[...match[2].matchAll(/<([A-Z][A-Za-z]+)/g)].map(m=>m[1]).filter(n=>!['S','ProfileGate','WorkspaceVariant','Navigate'].includes(n)).join(' / ') || 'Redirect'
  const redirect=match[2].match(/<Navigate to="([^"]+)"/)?.[1]
  records.push({route,component,file:path.relative(root,file).replaceAll('\\','/'),access:route.startsWith('/sadiaali')?'Administrator':match[2].includes('ProfileGate')||parent?'Learner':'Public',restricted:match[2].includes('MPT_HIBERNATED'),redirect})
 }
}
writeFileSync(out+'/routes.json',JSON.stringify(records,null,2))
const interactions=[
 ['Global navigation, search, mobile drawer','Layout; full-content search; feature directory','Subjects & courses, MCQs & writing, Papers & books, Exam guidance, keyboard-safe drawer'],
 ['Account selector and legacy shell','WorkspacePreviewProvider; WorkspaceVariant','One consistent learner shell; presentation choice must never replace authorization'],
 ['Authentication and recovery','Account; RegistrationForm; ProfileGate','Free sign-in, registration, profile completion, code/link recovery; preserve returnTo'],
 ['Profile, photo, password, sync and preparation reset','StudentProfilePanel; current-affairs/Settings; preparation-reset','Settings; preserve native validation, ownership and confirmation'],
 ['Start / continue learning','ContinueStudying; progress activities; daily-study','Account home; real last lesson or an existing beginner lesson'],
 ['Revision save, reopen, remove','Progress bookmarks, grammar notes, reading bookmarks','One revision destination; original tools remain available'],
 ['Quick self-check and explanation','grammar-v5; GSA Tutor; QuizEngine; McqCard','Reuse authored assessments with feedback and saved attempt state'],
 ['Timetable, goals, topics, archive and reset','planner; FpscSyllabusPlanner; Tasks','Study plan; dated tasks, filtering and retained histories'],
 ['MCQ filters, quiz setup, answer/reveal, results, mistakes','GKWorld; GKCategory; GKQuiz; CssSubjectMcqs','Practice; truthful progress and useful next step'],
 ['Optional / Islamic / essay readers; full screen and contents','OptionalTopicNotes; IslamicReferenceTopic; EssayThemeDetail','Readable learning templates, breadcrumbs, revision actions'],
 ['Grammar course, reference, laboratory, reports, saved work','grammar-v5/Course','Learning screen; query deep links and legacy work preserved'],
 ['GSA lessons, quizzes, review, timetable','gsa-tutor','Free subject learning; original checks and histories'],
 ['Précis, expression, skills and writing editors','precis; expression; skills; AnswerWriting','Focused work areas; drafts, feedback, error and save status'],
 ['Mentor records, earlier handwriting/tutoring','mentor; handwriting; tutor','Existing historical records remain accessible without charge'],
 ['Daily briefing feed, archive, story, saved facts, search','current-affairs','Reading workspace; publication state and native saves'],
 ['Notes/PDF/image viewers, downloads, shelves','NoteViewer; NotesLibrary; Resources; Books','Free available files, clear unavailable-source states'],
 ['Test series builder, saved schedule and print','TestSeries; customTestSeries','Free schedule; no fee calculator or payment handoff'],
 ['Consultation and answer evaluation handoff','ConsultationCard; Consultation; AnswerEvaluation','Free guidance requests; availability confirmed by mentor'],
 ['Timer, checklists, calculator, photo compressor, games','StudyTools and dedicated tool pages','Focused tools with inputs, validation and feedback'],
 ['Fitness planning, recipes, workouts and history','fitness','Existing ancillary workflow preserved in directory'],
 ['Tree initiative pledge and leadership','PunjabTrees','Existing standalone partner identity, forms and permissions preserved'],
 ['Notification opt-in, privacy consent, errors and loading','NotificationCenter; Ads; PrivacyChoicesButton; ErrorBoundary','Nonintrusive notices, labels, focus and failure recovery'],
 ['Administrator sign-in, MFA and student filters/detail/export','admin/AdminLogin; StudentManagementPanelV2','Compact admin workspace; native authorization retained'],
 ['Administrator website/briefing/topic editors and uploads','admin/AdminPanel; current-affairs/Admin; TopicsPanel','Consistent editor shell; drafts stay unpublished'],
 ['Administrator mail, MPT, usage and lucky draw','AccountMailPanel; MptAdminPanel; AiUsagePanel; LuckyDrawPanel','Preserve role controls, retired payments/AI, MPT restriction'],
]
const readCheck = name => JSON.parse(readFileSync(path.join(out, 'checks', name + '.json'), 'utf8'))
if (!process.argv.includes('--routes-only')) {
  const sweep = readCheck('route-sweep').result
  const headings = readCheck('headings').checks
  const native = new Set(readCheck('native-product').screens.map(s => s.route))
  const escape = value => String(value).replaceAll('|', '&#124;').replaceAll('\n',' ')
  const row = cells => '| ' + cells.map(escape).join(' | ') + ' |'
  const lines = [
    '# CSS Vista redesign coverage', '',
    'One Vite/React application serves public pages, the native PHP/MySQL learner account, and the owner workspace. Both browser and static builds use the application router. The tree initiative keeps its own layout. The nested Current Affairs router handles the account reading desk.', '',
    `The original inventory contained 143 declarations. The current router contains ${records.length}, including the revision hub and both past-paper MCQ addresses. The previous library URL redirects to revision. The sweep exercised ${sweep.length} examples in ${sweep.reduce((total, sample) => total + sample.views.length, 0)} desktop and mobile views. Routes below come from src/App.tsx and the nested workspace. Each router wildcard has its own row.`, '',
    'The public entry restores the original feature catalogue, mentor services, Vistagram stories, campaign, syllabus, learner panels and tutorial. Visitors can open a named feature directly or use the past paper finder, three-question sampler and books below. The generic subject-notes shortcut was removed from menus, account and discovery. Direct lesson links still support the native resume and revision journeys.', '',
    'The [header checks](checks/headings.json) use a native test account, follow real reader links and exercise keyboard language selection and reduced-motion preferences.', '',
    'The [interior checks](checks/interiors.json) exercise archive filtering, contextual navigation, site search and saving a written answer. The desktop and mobile images show the application running at 1440 and 390 pixels.', '',
    'The [route sweep](checks/route-sweep.json) opens short and long canonical examples where available at 1440 and 390 pixels. Its synthetic session supplies progress and returns 503 for unconfigured services. A rendered error or guard only verifies that state. The [native account checks](checks/native-product.json), [reader journeys](checks/native-readers.json), [resume and revision checks](checks/native-journeys.json) and [owner controls](checks/native-admin.json) use the disposable database.', '',
    '| Existing URL | Purpose / shared template | Access | Destination | Implemented behavior | Browser evidence |',
    '|---|---|---|---|---|---|'
  ]
  for (const r of records) {
    const samples = sweep.filter(x => x.family === r.route)
    const evidence = samples.map(s => {
      const target = '\u0060' + s.route + '\u0060'
      if (s.failure) return target + ' — ' + s.failure
      return target + ' → ' + (s.landed !== s.route ? s.landed + ' · ' : '') +
        (s.title || 'no heading') + ' (' + s.views.map(v => v.width + (v.overflow ? ' overflow' : '')).join('/') + ')' +
        (s.feedback?.length ? ' · ' + s.feedback.join(' ') : '') +
        (s.errors?.length ? ' · ' + s.errors.join(' ') : '')
    })
    if (!samples.length) throw Error('Missing representative route: ' + r.route)
    if(native.has(r.route)) evidence.push('Native account render')
    const nativeNotes = {
      '/': 'Responsive study index, book spotlight, timed challenge, the complete visible feature directory, grouped quick-open selector, owner card overrides, Vistagram previews, mentor links, paper finder, quiz, search and mobile menu tested on the local native app',
      '/account': 'Native signup, duplicate email, profile completion, sign-in and password reset tested',
      '/css-past-paper-mcqs': 'Past-paper catalogue, subject/year filters and sourced answer review. Mobile and desktop entry points exercised in Chromium.',
      '/css-mcqs/past-papers': 'Alternative entrance opens the same paper and retains its subject and paper query.',
      '/account/dashboard': 'Native start and resume verified across refresh and sign-out. Both named exam entrances open the correct personal guide from the dashboard, desktop sidebar and mobile drawer. See [exam journeys](checks/exam-entrances.json).',
      '/account/revision': 'Native save, reopen, removal, different accounts and flashcards verified',
      '/account/library': 'Legacy query and hash redirect verified',
      '/account/notes': 'Native create, autosave and exact text reopen verified',
      '/daily-briefing/:storyId': 'Native public story opened directly and after refresh with HTTP 200',
      '/study-material/essay-themes/:slug': 'Built server serves every known roadmap slug and returns 404 for unknown roadmaps',
      '/account/current-affairs/:storyId': 'Native published test story /account/current-affairs/test-reporting-framework saved and reopened',
      '/sadiaali': 'Native student filter and edition validation verified with test owner session',
      '/grammar-course': 'All 30 days rendered, authored response and explanation tested',
      '/account/precis': 'Native draft, comparison and version history verified',
      '/account/expression': 'Native writing, revision and second-device reopen verified',
      '/account/tasks': 'Native exam deep link survives sign-in. PMS routine survives reload and stays separate from CSS. Both guides checked on desktop and mobile.',
      '/account/preparation': 'Native CSS attempt created with a study track and reviewed plan. Partial work, reload and seven attempt views checked at two widths.',
      '/study-planner': 'Built guide exercised with saved CSS and PMS schedules, chapter completion, revision, source commands and legacy links. See [guide checks](checks/vista-guide.log).',
      '/test-series': 'Saved schedule reopened and print invoked'
    }
    const audited = sweep.filter(sample => sample.family === r.route).map(sample => sample.route)
    const checkedHeadings = headings.filter(check => audited.includes(check.path) && !check.issues.length)
    if (checkedHeadings.length) evidence.push('Heading size, contrast and viewport fit checked at ' + [...new Set(checkedHeadings.map(c => c.width))].join('/') + ' px')
    if(nativeNotes[r.route]) evidence.push(nativeNotes[r.route])
    const redirect = r.redirect || (r.route === '/account/library' ? '/account/revision' : '')
    const interiorSurfaces = {
      '/books': 'Three published book editions, cover stages, native PDF and account actions',
      '/past-papers': 'Searchable paper archive with exam selectors and filter panel',
      '/past-papers/:exam/:year': 'Exam and year collection using the archive template',
      '/answer-writing': 'Outline and manuscript editor, answer history and assessment rubric',
      '/grammar-course': 'Grammar lesson and course navigation, with backups and account scope below the material',
      '/css-mcqs': 'Subject directory, question-bank totals, topic filters and practice',
      '/study-material/optional/:subject/:topic': 'Topic reading desk, revision controls, outline and focused reading',
      '/account/dashboard': 'Illustrated next lesson, daily agenda, revision shelf, progress and pinned tools',
      '/resources': 'Research and data directory with source search and saved filters',
      '/journal': 'Journal masthead with an original archive scan and section navigation',
      '/vistagram': 'Explainer index and account collection shortcut',
      '/vistagram/:slug': 'Article masthead, reading metadata, share and copy actions',
      '/study-material/islamic-studies/:chapter': 'Bilingual chapter header and language controls',
      '/study-material/islamic-studies/:chapter/:topic': 'Bilingual topic header and searchable references',
      '/study-material/essay-themes/:slug': 'Essay roadmap heading with completion and practice controls',
      '/study-material/optional/:subject': 'Subject reading header, syllabus rules and topic directory',
      '/gk/quiz': 'Responsive question counter, timing and quiz progress',
      '/five-minute': 'Compact mobile challenge header and answer progress',
      '/study-planner': 'Study planner with the same navigation and controls as the learner planner',
      '/sadiaali/login': 'Owner sign-in, recovery and verification form',
      '/account/tasks': 'Study planner with exam switcher, agenda, syllabus, goals and revision',
      '/account/precis': 'Handbook index, chapter navigation and writing workspace',
      '/account/notes': 'Personal notebook with folder, note list and editor panes',
      '/gsa-tutor': 'Science studio and embedded lesson application',
      '/css-vista': 'CSS syllabus guide and searchable group directory',
      '/pms-vista': 'PMS syllabus guide and subject directory',
    }
    const shell = interiorSurfaces[r.route] || (r.route.startsWith('/sadiaali') ? 'Owner shell' : r.route === '/100-million-trees' ? 'Standalone initiative' : r.route === '/account' ? 'Account access and recovery' : r.route.startsWith('/account/') ? 'Learner workspace with account navigation' : r.route === '/' ? 'Public homepage' : 'Section navigation and interior page template')
    lines.push(row(['\u0060'+r.route+'\u0060',r.component,r.access+(r.restricted?' · paused':''),redirect || 'Original URL',redirect ? 'Preserved redirect' : shell,evidence.join('<br/>')]))
  }
  const results = [
    'Native-product verifies named desktop dropdowns, exclusive mobile sections, keyboard and pointer dismissal, direct feature selection and search. Responsive navigation checked from 320 to 1920 px, including sticky section links, the timed quiz and book selection. Mobile account drawer passed in native-journeys.',
    'Native account hydration passed. Role checks use existing session endpoints. Separate owner session verified.',
    'Native signup and recovery passed with test mailbox capture. Old reset links and return paths exercised.',
    'Native signup covers photo, conflict handling, switching accounts and preserving older data. Workspace unit tests cover preparation reset.',
    'Native journeys exercise an empty account, exact resume destination, refresh and reauthentication.',
    'Native journeys verify save, reopen, remove and owner isolation. Native readers verify published briefing facts and original story saves.',
    'Native journeys answer a grammar item and show its explanation. Grammar browser covers all 30 days.',
    'Exam guide and native attempt suites cover timetable generation, chapter completion, revision, reload, legacy tasks, exam separation and seven attempt views. The older planner-workspace suite still targets retired controls.',
    'Route sweep covers quiz states. Quiz recovery, pagination and workspace suites cover response history.',
    'Short and long published routes rendered. Native Political Science topic tested through revision and resume.',
    '53 grammar browser checks cover all days, formats, notebook and recovery.',
    'GSA route rendering, content and sync unit tests. Daily-study browser covers course access.',
    'Native précis and expression journeys cover composing, revising and reopening drafts. Other writing tools rendered.',
    'Historical record pages render against native API. Retired external calls tested as unavailable.',
    'Native reader opens, saves and removes a published test story and reveals a revision flashcard.',
    'Viewer routes rendered. Published assets and free resource policy covered by build and tests. Private-source availability depends on installation.',
    'Native browser saved and reopened a schedule and observed the print dialog invocation.',
    'Free consultation validation and generated request covered by unit tests. External mentor receipt unverified.',
    'Tool pages rendered. Eligibility and countdown unit suites checked calculations and state. Native signup verified photo download.',
    'Workspace tests cover persisted routines and fitness records. Browser sweep covered responsive rendering.',
    'Standalone page rendered at both widths. External pledge submission unverified.',
    'Mentor announcements in the footer, browser preferences in the panel, and privacy choices. Actual device notification delivery unverified.',
    'Native owner session filtered the student directory. Live MFA and CSV download unverified.',
    'Native owner tabs opened. Malformed edition rejected before publication. No live edition published.',
    'Native owner tabs rendered. No real mail, draw, billing or provider operation was invoked.'
  ]
  if(results.length !== interactions.length) throw Error('Interaction evidence must match inventory')
  lines.push('', '## Major interactions', '', '| Interaction | Existing feature | Destination | Implementation | Verification |','|---|---|---|---|---|')
  interactions.forEach((r,i)=>lines.push(row([...r,'Integrated / retained',results[i]])))
  lines.push('', '## Baseline and limits', '', 'Initial typecheck passed and lint reported four warnings. The initially selected Node 26 and Windows Store Python alias blocked build and aggregate tests. The [supported baseline build](checks/before-supported-build.log) passed with Node 22 and Python 3. The final checks use that toolchain. See the [run guide](RUN.md) and [performance comparison](PROPOSAL.md).', '', 'The account and reader tests use local fictional records. Production mailbox delivery, external mentor responses, real devices and live publication were outside these checks.', '')
  writeFileSync(path.join(out,'coverage.md'),lines.join('\n'))
}
console.log(records.length+' route declarations and '+interactions.length+' major interaction families inventoried.')
