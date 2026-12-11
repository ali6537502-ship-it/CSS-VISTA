"""Build the subject packs from the corrected edition. Usage: python scripts/import_past_paper_practice.py INPUT.json"""
import argparse
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / 'src/features/past-paper-practice'
START = re.compile(r'^(?:\((\d{1,2})\)[.]?|(\d{1,2})\s*[.)]|\(([ivx]{1,6})\)|([ivx]{1,6})[.)]|(\d{1,2})(?=\s+[A-Za-z]))\s*(?=\S)', re.I)
OPTION = re.compile(r'(?:^|(?<=\s))\(([a-e])\)\s*', re.I)
PLAIN_OPTION = re.compile(r'(?:^|(?<=\s))([a-e])[.)]\s+', re.I)
INSTRUCTION = re.compile(r'^(?:\([a-z]\)\s*)?(?:choose|select|identify|pick|give|find|mark)\b.*(?:meaning|synonym|antonym|capitalized|opposite|underlined)', re.I)
FOOTER = re.compile(r'^(?:Page\s+\d|PART\s*[-–]|Time allowed|COMPETITIVE EXAMINATION|FEDERAL PUBLIC SERVICE|Q\.\s*No\.)', re.I)
COMPULSORY = {'English (Precis and Composition)', 'Current Affairs', 'Pakistan Affairs', 'General Science and Ability', 'Islamic Studies', 'Comparative Study of Major Religions'}
REFERENCE_PAIR = re.compile(r'\b(?:both|either|neither)\s*\([a-e]\)\s*(?:&|and|or|nor)\s*\([a-e]\)', re.I)
PAGE_END = re.compile(r'(?:\*{3,}|\bpage\s+\d+\s+of\s+\d+|the available original ends|the surviving copy breaks off)', re.I)
ROMAN_NUMBERS = 'i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi xvii xviii xix xx'.split()
PRINTED_ORDER = {label: i for i, label in enumerate(ROMAN_NUMBERS, 1)}
PRINTED_ORDER.update({str(i): i for i in range(1, 100)})


def slug(value):
    return re.sub('[^a-z0-9]+', '-', value.lower()).strip('-')


def safe_url(value):
    if urlsplit(value).scheme not in {'http', 'https'} or not urlsplit(value).hostname:
        raise ValueError(f'Invalid source URL: {value}')
    return value


def question(row, number, stem, options):
    encoded = json.dumps([row['url'], row['sourcepage'], number, stem, options], ensure_ascii=False).encode()
    ident = hashlib.sha256(encoded).hexdigest()[:18]
    return {'id': ident, 'number': number, 'stem': stem, 'choices': options, 'extract': row['seq']}


def read_inline_choices(row):
    questions = []
    for line in row['lines']:
        label = re.fullmatch(r'\(([a-j]|i{1,3}|iv|v)\) (.+)', line)
        if not label:
            raise ValueError(f'Unrecognized printed item: {line}')
        number, body = label.groups()
        if row['optionFormat'] == 'parenthesized list':
            match = re.fullmatch(r'(.+?)\s+\(([^()]*)\)', body)
            if not match:
                raise ValueError(f'Incomplete printed choices: {line}')
            stem, choices = match[1], match[2].split(', ')
        elif row['optionFormat'] == 'roman choices':
            parts = re.fullmatch(r'(.+?) \(i\) (.+?) \(ii\) (.+?) \(iii\) (.+)', body)
            if not parts:
                raise ValueError(f'Incomplete printed choices: {line}')
            stem, *choices = parts.groups()
        elif row['optionFormat'] == 'inline alternatives':
            printed = row['choicePhrases'][number]
            if body.count(printed) != 1:
                raise ValueError(f'Cannot locate printed alternatives: {line}')
            stem, choices = body, printed.split('/')
        else:
            raise ValueError(f'Unrecognized option format: {row["optionFormat"]}')
        if not 3 <= len(choices) <= 5 or any(not c.strip() for c in choices) or len(set(choices)) != len(choices):
            raise ValueError(f'Invalid printed choices: {line}')
        q = question(row, number, stem, choices)
        if row.get('instruction'):
            q['instruction'] = row['instruction']
        questions.append(q)
    return questions


def read_questions(row, context):
    if row.get('optionFormat') and not row['review']:
        return read_inline_choices(row), context
    lines = row['lines']
    context = row.get('instruction', context)
    if row['year'] == 2026 and row['subject'] == 'Comparative Study of Major Religions' and row['source'] == 'FPSC':
        # The printed Urdu translation follows each English question and its four options.
        lines = [line for line in lines if not re.search(r'[\u0600-\u06ff]', line)]
    if row['year'] == 2026 and row['subject'] == 'Philosophy' and row['source'] == 'FPSC':
        # Q17 prints its first option marker as a bare A.
        lines = [line.replace('A Kant (B) Descartes', '(A) Kant (B) Descartes', 1)
                 if line.startswith('A Kant (B) Descartes') else line for line in lines]
    if row['source'] == 'CSS Nexus' and row['subject'] == 'English (Precis and Composition)' and row['year'] in (1983, 1991):
        # These exams number the vocabulary items in Roman numerals below a two-line direction.
        if lines and re.match(r'^\d+\. ', lines[0]):
            context = ' '.join(lines[:2])
            lines = lines[2:]
        lines = [line for line in lines if line != '.']
        if row['year'] == 1983 and 'vi) Tentative:' in lines:
            # The fourth option is preserved in the second archival transcription cited in its review.
            pos = lines.index('vi) Tentative:')
            if lines[pos + 1:pos + 5] == ['a) expedient', 'b) nominal', 'c) provisional', 'vii) Demographic: Relating the study of:']:
                lines.insert(pos + 4, 'd) sensitive')
    if row['year'] == 2026 and row['subject'] == 'Geography' and lines and lines[-1] == str(row['sourcepage']):
        lines = lines[:-1]

    starts = [i for i, line in enumerate(lines) if START.match(line)]
    starts.append(len(lines))
    questions = []
    previous = 0
    for i, end in zip(starts, starts[1:]):
        for instruction in lines[previous:i]:
            if INSTRUCTION.search(instruction):
                context = instruction
        previous = i
        if row['review']:
            continue
        block = []
        for line in lines[i:end]:
            if INSTRUCTION.match(line) or FOOTER.match(line):
                break
            block.append(line)
        if not block:
            continue
        match = START.match(block[0])
        number = next(value for value in match.groups() if value)
        body = ' '.join([block[0][match.end():], *block[1:]]).strip()
        body = PAGE_END.split(body, maxsplit=1)[0].rstrip()
        label_text = REFERENCE_PAIR.sub(lambda match: 'x' * len(match[0]), body)
        labels = list(OPTION.finditer(label_text))
        if not labels:
            labels = list(PLAIN_OPTION.finditer(label_text))
        sequence = ''.join(label[1].lower() for label in labels)
        complete_three = sequence == 'abc' and re.fullmatch(r'None of (?:these|the above)[., ]*', body[labels[-1].end():], re.I)
        if sequence == 'abc' and number in row.get('confirmedThreeChoices', []):
            complete_three = True
        if not complete_three and sequence not in {'abcd', 'abcde'}:
            continue
        stem = body[:labels[0].start()].strip()
        options = [body[label.end():labels[j+1].start() if j+1 < len(labels) else None].strip() for j, label in enumerate(labels)]
        if not stem or any(not choice or len(choice)>250 for choice in options) or len(set(options)) != len(options):
            continue
        if re.search(r'\b(?:source book|remaining options|could not be confirmed|check scan)\b', body, re.I):
            continue
        if row['subject'].startswith('English (Precis') and not context:
            continue
        q = question(row, number, stem, options)
        if context and row['subject'].startswith('English (Precis'):
            q['instruction'] = context
        questions.append(q)
    return questions, context


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')


def apply_review(questions, review_path):
    reviews = {r['id']: r for r in json.loads(review_path.read_text(encoding='utf8'))}
    if reviews.keys() - {q['id'] for q in questions}:
        raise ValueError(f'Question text changed; recheck the editorial review in {review_path}')
    for q in questions:
        review = reviews.get(q['id'])
        if not review or 'answer' not in review:
            continue
        if correction := review.get('displayCorrection'):
            i = correction['index']
            assert q['choices'][i] == correction['from']
            q['choices'][i] = correction['to']
        references = review['references']
        if not references or not review['explanation'].strip() or not all(ref['label'].strip() and safe_url(ref['url']) for ref in references):
            raise ValueError(f'Incomplete answer review for {q["id"]}')
        q['review'] = {'explanation': review['explanation'], 'references': references}
        q['key'] = {'choice': q['choices'].index(review['answer'])}
    return set(reviews)


def apply_publisher_key(questions, sources, editorial_ids):
    by_id = {q['id']: q for q in questions}
    seen = set()
    for url, entries in sources.items():
        safe_url(url)
        if urlsplit(url).hostname != 'cssprep.com.pk':
            raise ValueError(f'Unexpected publisher: {url}')
        for ident, (answer, number) in entries.items():
            if ident in seen or ident in editorial_ids or ident not in by_id:
                raise ValueError(f'Stale or conflicting publisher key: {ident}')
            q = by_id[ident]
            if q['choices'].count(answer) != 1 or not re.fullmatch(r'[0-9]{1,2}', number):
                raise ValueError(f'Invalid published answer for {ident}')
            q['key'] = {'choice': q['choices'].index(answer)}
            q['review'] = {'publisher': True, 'references': [{'label': f'CSSPrep · Q{number}', 'url': url}]}
            seen.add(ident)


def build(rows):
    subjects = defaultdict(lambda: defaultdict(list))
    for row in rows:
        subjects[row['subject']][row['year'], row['name']].append(row)
    supplements = Path(__file__).with_name('past-paper-transcriptions.json')
    supplemented = set()
    for source in json.loads(supplements.read_text(encoding='utf8')):
        supplemented.add((source['subject'], source['year'], source['name']))
        group = subjects[source['subject']][source['year'], source['name']]
        if source.get('replacesPage'):
            matches = [i for i, row in enumerate(group)
                       if (row['url'], row['sourcepage']) == (source['url'], source['sourcepage'])]
            if len(matches) != 1:
                raise ValueError(f'Expected one original page for {source["url"]} page {source["sourcepage"]}')
            i = matches[0]
            group[i] = {**group[i], **source, 'seq': group[i]['seq']}
            continue
        seq = max((row['seq'] for row in group), default=0) + 1
        group.append({**source, 'seq': seq})
    reviews_dir = Path(__file__).parent / 'past-paper-reviews'
    published = json.loads((reviews_dir / 'publisher-keys.json').read_text(encoding='utf8'))
    index = []
    for subject, papers in sorted(subjects.items()):
        pack = {}
        entries = []
        for (year, name), rows in sorted(papers.items(), key=lambda item: (-item[0][0], item[0][1])):
            paper_id = str(year) + ('-' + slug(name) if name else '')
            review_path = reviews_dir / f'{slug(subject)}-{paper_id}.json'
            sources = published.get(slug(subject), {}).get(paper_id, {})
            if not sources and not review_path.exists():
                continue
            extracts, questions, seen = [], [], set()
            context = ''
            for row in rows:
                extract = {'id': row['seq'], 'source': row['source'], 'url': safe_url(row['url']), 'page': row['sourcepage'],
                           'part': row.get('partlabel', '')}
                if row.get('second'):
                    extract['second'] = safe_url(row['second'])
                extracts.append(extract)
                parsed, context = read_questions(row, context if subject.startswith('English (Precis') else '')
                for q in parsed:
                    if q['id'] not in seen:
                        questions.append(q)
                        seen.add(q['id'])
            editorial_ids = apply_review(questions, review_path) if review_path.exists() else set()
            apply_publisher_key(questions, sources, editorial_ids)
            questions = [q for q in questions if 'key' in q]
            if not questions:
                continue
            if (subject, year, name) in supplemented:
                if all(q['number'].lower() in PRINTED_ORDER for q in questions):
                    questions.sort(key=lambda q: PRINTED_ORDER[q['number'].lower()])
            sources = {q['extract'] for q in questions}
            pack[paper_id] = {'questions': questions, 'extracts': [e for e in extracts if e['id'] in sources]}
            entry = {'id': paper_id, 'year': year, 'name': name, 'count': len(questions)}
            reported_counts = {row['printedCount'] for row in rows if 'printedCount' in row}
            if reported_counts:
                if len(reported_counts) != 1 or len(questions) > min(reported_counts):
                    raise ValueError(f'Inconsistent printed question count for {subject} {paper_id}')
                entry['printedCount'] = reported_counts.pop()
            elif year == 2026:
                printed = {int(m[1]) for row in rows for line in row['lines']
                           if (m := re.match(r'^(\d{1,2})[.)]\s+', line))}
                if printed == set(range(1, 21)):
                    entry['printedCount'] = len(printed)
            elif subject == 'English (Precis and Composition)' and (year, name) in [(1983, 'Vocabulary'), (1991, 'Phrasal verbs')]:
                entry['printedCount'] = 16 if year == 1983 else 5
            entries.append(entry)
        if not entries:
            continue
        key = slug(subject)
        index.append({'id': key, 'name': subject, 'kind': 'Compulsory' if subject in COMPULSORY else 'Optional', 'papers': entries})
        write(ROOT / 'packs' / (key+'.json'), pack)
    if not index:
        raise ValueError('Input contains no reviewed quizzes')
    catalogue = ROOT / 'catalogue.json'
    if catalogue.exists():
        previous = {subject['id'] for subject in json.loads(catalogue.read_text(encoding='utf8'))}
        for key in previous - {subject['id'] for subject in index}:
            path = (ROOT / 'packs' / f'{key}.json').resolve()
            if path.parent != (ROOT / 'packs').resolve() or key != slug(key):
                raise ValueError(f'Invalid generated pack path: {key}')
            path.unlink(missing_ok=True)
    write(catalogue, index)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('input', type=Path)
    build(json.loads(parser.parse_args().input.read_text(encoding='utf8')))
