// FPSC Notifications - CSS 2027 and CSS 2027 Important Dates.
// Only official FPSC notifications are published. No invented dates.
// The owner adds official notifications through the admin panel as FPSC releases them.

export interface FpscNotification2027 {
  id: string
  title: string
  date: string // publication date (ISO) or ''
  category:
    | 'MPT Advertisement'
    | 'MPT Applications'
    | 'MPT Examination'
    | 'MPT Result'
    | 'Written Applications'
    | 'Written Examination'
    | 'Admission Certificate'
    | 'Rules & Eligibility'
    | 'Psychological Assessment'
    | 'Viva Voce'
    | 'Final Result'
    | 'General'
  summary: string
  officialUrl: string // official FPSC link or PDF
}

export const css2027ScheduleSource = {
  title: 'FPSC Advance Public Notice - CSS Competitive Examination 2027',
  url: 'https://www.fpsc.gov.pk/uploads/content/1783075774884_Advance_Public_Notice_-_CSS_Competitive_Examination-2027.pdf',
  published: '2026-07-05',
  lastVerified: '2026-12-17',
}

export const notifications2027: FpscNotification2027[] = [
  {
    id: 'css-ce-2027-centre-change-cutoff',
    title: 'CSS 2027: Examination centre change window closed',
    date: '2026-12-16',
    category: 'Written Examination',
    summary: 'FPSC is no longer accepting requests to change examination centres or cities after 16 December 2026. Candidates should appear at their allotted centre.',
    officialUrl: 'https://www.fpsc.gov.pk/uploads/content/1797417868660_Public_Notice_--_CSS-2027_Change_of_Center.pdf',
  },
  {
    id: 'css-ce-2027-written-admission-certificates',
    title: 'CSS 2027 written examination: Admission certificates',
    date: '2026-11-08',
    category: 'Admission Certificate',
    summary: 'FPSC says it will upload written-examination admission certificates by 8 January 2027. Candidates must download their own certificates from FPSC; no separate postal notice will be sent. The written examination is tentatively scheduled to start on 27 January 2027.',
    officialUrl: 'https://www.fpsc.gov.pk/uploads/content/1794127244067_CSS_2027_Advertisement.pdf',
  },
  {
    id: 'mpt-ce-2027-rescheduled',
    title: 'Revised date - MPT for CSS Competitive Examination 2027',
    date: '2026-08-19',
    category: 'MPT Examination',
    summary: 'FPSC rescheduled the CSS CE-2027 MPT to Saturday, 10 October 2026, replacing the previously announced date of 27 September 2026.',
    officialUrl: 'https://fpsc.gov.pk/uploads/content/1787222788872_Public_Notice_-_Re-Scheduling_of_MPT-2027.pdf',
  },
  {
    id: 'mpt-ce-2027-public-notice',
    title: 'Public Notice - MPT for CSS Competitive Examination 2027',
    date: '2026-08-02',
    category: 'MPT Advertisement',
    summary: 'FPSC opened the CE-2027 MPT application cycle. Online applications closed on 20 August 2026; FPSC later rescheduled the examination to 10 October 2026.',
    officialUrl: 'https://www.fpsc.gov.pk/uploads/content/1785753970885_MPT_CE-2027.pdf',
  },
  {
    id: 'css-2027-advance-notice',
    title: 'Advance Public Notice - CSS Competitive Examination 2027',
    date: '2026-07-05',
    category: 'General',
    summary: 'FPSC announced the tentative MPT and written-examination schedule for CSS CE-2027. The notice includes the MPT notice/application window, MPT date, written application window, hardcopy deadline and written-examination commencement date.',
    officialUrl: css2027ScheduleSource.url,
  },
  {
    id: 'rules-standing',
    title: 'CSS Competitive Examination - Rules & Syllabus (standing document)',
    date: '',
    category: 'Rules & Eligibility',
    summary: 'The CSS CE Rules and syllabus govern eligibility, subjects and the examination structure for CSS 2027. Always rely on the FPSC-published version.',
    officialUrl: 'https://www.fpsc.gov.pk/',
  },
]

export type DateStatus = 'Official' | 'Tentative' | 'To Be Announced'

export interface CssDate {
  id: string
  item: string
  date: string
  status: DateStatus
}

// Dates reflect the recorded FPSC notices. Tentative dates remain subject to change.
// A blank date means this archive has not recorded one.
export const css2027Dates: CssDate[] = [
  { id: 'd0', item: 'Advance public notice published', date: '2026-07-05', status: 'Official' },
  { id: 'd1', item: 'MPT public notice', date: '2026-08-02', status: 'Official' },
  { id: 'd2', item: 'MPT online applications open', date: '2026-08-03', status: 'Official' },
  { id: 'd3', item: 'MPT online application deadline', date: '2026-08-20', status: 'Official' },
  { id: 'd4', item: 'MPT examination', date: '2026-10-10', status: 'Official' },
  { id: 'd5', item: 'MPT result date', date: '', status: 'To Be Announced' },
  { id: 'd5a', item: 'Written examination advertisement', date: '2026-11-08', status: 'Tentative' },
  { id: 'd6', item: 'Written online applications open', date: '2026-11-10', status: 'Tentative' },
  { id: 'd7', item: 'Written online application deadline', date: '2026-11-25', status: 'Tentative' },
  { id: 'd7a', item: 'Hardcopy application and documents deadline', date: '2026-12-04', status: 'Tentative' },
  { id: 'd8', item: 'Written examination commences', date: '2027-01-27', status: 'Tentative' },
  { id: 'd9', item: 'Detailed written examination date sheet', date: '', status: 'To Be Announced' },
  { id: 'd10', item: 'MPT fee and payment deadline', date: '', status: 'To Be Announced' },
  { id: 'd11', item: 'MPT admission certificate availability', date: '', status: 'To Be Announced' },
  { id: 'd12', item: 'Written examination fee deadline', date: '', status: 'To Be Announced' },
  { id: 'd13', item: 'CSS 2027 eligibility cut-off details', date: '', status: 'To Be Announced' },
  { id: 'd14', item: 'Written examination admission certificates (FPSC upload by this date)', date: '2027-01-08', status: 'Official' },
  { id: 'd14a', item: 'Examination centre change request cutoff (closed)', date: '2026-12-16', status: 'Official' },
  { id: 'd15', item: 'Written examination result', date: '', status: 'To Be Announced' },
  { id: 'd16', item: 'Medical examination schedule', date: '', status: 'To Be Announced' },
  { id: 'd17', item: 'Psychological assessment schedule', date: '', status: 'To Be Announced' },
  { id: 'd18', item: 'Viva voce schedule', date: '', status: 'To Be Announced' },
  { id: 'd19', item: 'CSS 2027 final result', date: '', status: 'To Be Announced' },
]
