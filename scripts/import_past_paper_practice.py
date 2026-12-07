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
# Editorial answers verified against Cambridge Dictionary for these exact printed prompts and choices.
VOCABULARY = {
    'ENIGMA': 'Conundrum', 'HACKNEYED': 'Clichéd', 'PANACEA': 'Elixir',
    'INSCRUTABLE': 'Mysterious', 'REVERIE': 'Daydream', 'SUMPTUOUS': 'Luxurious',
    'BESPOKE': 'Tailored', 'CANDOUR': 'Evasiveness', 'EUPHORIA': 'Melancholy',
    'OBLIVIOUS': 'Conscious', 'AMELIORATE': 'Impair', 'BENIGN': 'Malicious',
    'CACOPHONY': 'Stillness',
}
REFERENCE_PAIR = re.compile(r'\b(?:both|either|neither)\s*\([a-e]\)\s*(?:&|and|or|nor)\s*\([a-e]\)', re.I)
PAGE_END = re.compile(r'(?:\*{3,}|\bpage\s+\d+\s+of\s+\d+|the available original ends|the surviving copy breaks off)', re.I)


def slug(value):
    return re.sub('[^a-z0-9]+', '-', value.lower()).strip('-')


def safe_url(value):
    assert urlsplit(value).scheme in {'http', 'https'} and urlsplit(value).hostname, value
    return value


def read_questions(row, context):
    lines = row['lines']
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
        # Ambiguous source lines stay readable in the full transcript.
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
        ident = hashlib.sha256(json.dumps([row['url'], row['sourcepage'], number, stem, options], ensure_ascii=False).encode()).hexdigest()[:18]
        q = {'id': ident, 'number': number, 'stem': stem, 'choices': options, 'extract': row['seq']}
        if context and row['subject'].startswith('English (Precis'):
            q['instruction'] = context
        word = stem.rstrip(':.').upper()
        if row['subject'].startswith('English (Precis') and row['year'] == 2026 and VOCABULARY.get(word) in options:
            q['key'] = {'choice': options.index(VOCABULARY[word]), 'url': 'https://dictionary.cambridge.org/dictionary/english/' + word.lower()}
        questions.append(q)
    return questions, context


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')


def apply_review(questions, review_path):
    reviews = {r['id']: r for r in json.loads(review_path.read_text(encoding='utf8'))}
    if set(reviews) != {q['id'] for q in questions}:
        raise ValueError(f'Question text changed; recheck the editorial review in {review_path}')
    for q in questions:
        review = reviews[q['id']]
        if correction := review.get('displayCorrection'):
            i = correction['index']
            assert q['choices'][i] == correction['from']
            q['choices'][i] = correction['to']
        q['review'] = {'explanation': review['explanation'], 'references': review['references']}
        if 'answer' in review:
            q['key'] = {'choice': q['choices'].index(review['answer']), 'url': safe_url(review['references'][0]['url'])}


def build(rows):
    subjects = defaultdict(lambda: defaultdict(list))
    for row in rows:
        subjects[row['subject']][row['year'], row['name']].append(row)
    index = []
    for subject, papers in sorted(subjects.items()):
        pack = {}
        entries = []
        for (year, name), rows in sorted(papers.items(), key=lambda item: (-item[0][0], item[0][1])):
            paper_id = str(year) + ('-' + slug(name) if name else '')
            extracts, questions, seen = [], [], set()
            context = ''
            for row in rows:
                extract = {'id': row['seq'], 'source': row['source'], 'url': safe_url(row['url']), 'page': row['sourcepage'],
                           'review': row['review'], 'lines': row['lines'], 'part': row.get('partlabel', '')}
                if row.get('second'):
                    extract['second'] = safe_url(row['second'])
                extracts.append(extract)
                parsed, context = read_questions(row, context if subject.startswith('English (Precis') else '')
                for q in parsed:
                    if q['id'] not in seen:
                        questions.append(q)
                        seen.add(q['id'])
            review_path = Path(__file__).parent / 'past-paper-reviews' / f'{slug(subject)}-{paper_id}.json'
            if review_path.exists():
                apply_review(questions, review_path)
            pack[paper_id] = {'questions': questions, 'extracts': extracts}
            entries.append({'id': paper_id, 'year': year, 'name': name, 'count': len(questions)})
        key = slug(subject)
        index.append({'id': key, 'name': subject, 'kind': 'Compulsory' if subject in COMPULSORY else 'Optional', 'papers': entries})
        write(ROOT / 'packs' / (key+'.json'), pack)
    write(ROOT / 'catalogue.json', index)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('input', type=Path)
    build(json.loads(parser.parse_args().input.read_text(encoding='utf8')))
