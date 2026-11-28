import importlib.util
from pathlib import Path
import unittest


MONITOR_PATH = Path(__file__).resolve().parents[2] / 'scripts' / 'seo' / 'monitor-production.py'
SPEC = importlib.util.spec_from_file_location('monitor_production', MONITOR_PATH)
MONITOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MONITOR)


class RetiredBooksTests(unittest.TestCase):
    def test_sitemap_excludes_entire_retired_route_family(self):
        for path in ('/book-summaries', '/Book-Summaries/old-slug/', '/book%2Dsummaries/unknown'):
            with self.subTest(path=path):
                self.assertTrue(MONITOR.is_retired_book_url(MONITOR.ORIGIN + path))
        self.assertFalse(MONITOR.is_retired_book_url(MONITOR.ORIGIN + '/book-summaries-guide'))

    def test_direct_410_with_noindex_is_healthy(self):
        result = MONITOR.inspect_retired_book(
            {'status': 410, 'headers': {'X-Robots-Tag': 'noindex, nofollow'}},
            MONITOR.ORIGIN + '/book-summaries',
        )
        self.assertEqual(result['errors'], [])

    def test_restored_page_redirect_and_missing_noindex_fail(self):
        url = MONITOR.ORIGIN + '/book-summaries/why-nations-fail'
        for status in (200, 404):
            with self.subTest(status=status):
                result = MONITOR.inspect_retired_book({'status': status, '_body': '<meta name="robots" content="noindex">'}, url)
                self.assertEqual(len(result['errors']), 1)
        redirected = MONITOR.inspect_retired_book({'status': 410, 'redirects': ['/old'], 'headers': {'X-Robots-Tag': 'noindex'}}, url)
        self.assertEqual(len(redirected['errors']), 1)
        missing_noindex = MONITOR.inspect_retired_book({'status': 410}, url)
        self.assertEqual(len(missing_noindex['errors']), 1)


if __name__ == '__main__':
    unittest.main()
