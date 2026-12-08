"""
Record one run of the monthly legal watch in Supabase (tables from migration 014).

  python3 scripts/legal_watch_record.py RESULT.json            # check the file, write nothing
  python3 scripts/legal_watch_record.py RESULT.json --apply    # write the run and update the items

RESULT.json:
{
  "summary": "One line, in Portuguese: 'Nenhuma mudança' or 'N mudança(s) que afetam o app'",
  "report":  "The full report (markdown)",
  "items": [
    {"slug": "pa-act-74-2026", "status": "unchanged|changed|unconfirmed",
     "note": "What was found, with dates", "sources": ["https://official.source/..."]}
  ]
}
Every watched item must appear exactly once. Only the legal-watch tables are
written; questions are never touched. Credentials come from .env.local and are
never printed.
"""
import json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUSES = {'unchanged', 'changed', 'unconfirmed'}


def env():
    e = {}
    for line in open(os.path.join(ROOT, '.env.local')):
        line = line.strip()
        if line and not line.startswith('#') and '=' in line:
            k, v = line.split('=', 1)
            e[k] = v.strip().strip('"').strip("'")
    return e


E = env()
URL, KEY = E['NEXT_PUBLIC_SUPABASE_URL'], E['SUPABASE_SERVICE_ROLE_KEY']


def call(method, path, body=None):
    h = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json',
         'Prefer': 'return=representation'}
    req = urllib.request.Request(URL + '/rest/v1/' + path, method=method, headers=h,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        raw = urllib.request.urlopen(req).read().decode()
        return json.loads(raw) if raw.strip() else None
    except urllib.error.HTTPError as e:
        sys.exit('%s %s -> %s %s' % (method, path.split('?')[0], e.code, e.read().decode()[:300]))


def main():
    args = [a for a in sys.argv[1:] if a != '--apply']
    if len(args) != 1:
        sys.exit(__doc__)
    res = json.load(open(args[0]))
    known = {r['slug'] for r in call('GET', 'legal_watch_items?select=slug')}
    items = res.get('items') or []
    slugs = [i.get('slug') for i in items]
    errors = []
    if not str(res.get('summary', '')).strip():
        errors.append('summary is empty')
    for i in items:
        if i.get('slug') not in known:
            errors.append('unknown slug %r' % i.get('slug'))
        if i.get('status') not in STATUSES:
            errors.append('%s: status must be one of %s' % (i.get('slug'), sorted(STATUSES)))
        if i.get('status') == 'changed' and not i.get('sources'):
            errors.append('%s: a change needs at least one official source' % i.get('slug'))
    missing = known - set(slugs)
    if missing:
        errors.append('items not reported: ' + ', '.join(sorted(missing)))
    dupes = {s for s in slugs if slugs.count(s) > 1}
    if dupes:
        errors.append('reported twice: ' + ', '.join(sorted(dupes)))
    if errors:
        sys.exit('Not recorded:\n  ' + '\n  '.join(errors))

    changes = sum(i['status'] == 'changed' for i in items)
    unconfirmed = sum(i['status'] == 'unconfirmed' for i in items)
    print('run: %d changed, %d not confirmed, %d unchanged' % (changes, unconfirmed, len(items) - changes - unconfirmed))
    if '--apply' not in sys.argv:
        print('dry run - nothing written (add --apply)')
        return

    run = call('POST', 'legal_watch_runs', {
        'summary': res['summary'].strip(), 'report': res.get('report'),
        'changes': changes, 'unconfirmed': unconfirmed,
    })[0]
    for i in items:
        call('PATCH', 'legal_watch_items?slug=eq.' + i['slug'], {
            'last_status': i['status'], 'last_note': i.get('note'),
            'last_sources': i.get('sources') or [], 'last_checked_at': run['run_at'],
            'updated_at': run['run_at'],
        })
    print('recorded run', run['id'], 'at', run['run_at'])


if __name__ == '__main__':
    main()
