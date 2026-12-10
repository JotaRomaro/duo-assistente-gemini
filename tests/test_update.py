import json
import threading
import unittest
import urllib.error
import urllib.request
from unittest.mock import MagicMock, patch
from test_server import m


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.question = dict(type='cloze', kind='text', family='multipleGaps', options=[],
                             text='Complete as lacunas.', responseMode='gap_fields', fieldCount=2,
                             template='She [LACUNA] here and they [LACUNA] there.')

    def test_field_contract(self):
        self.assertTrue(m.valid_exercise(self.question))
        for changes in (dict(fieldCount=True), dict(fieldCount=1), dict(fieldCount=3),
                        dict(fieldCount=13), dict(template='[LACUNA]'), dict(kind='choice'),
                        dict(options=['is']), dict(type='translate')):
            with self.subTest(changes=changes):
                self.assertFalse(m.valid_exercise(dict(self.question, **changes)))

    def analyze(self, data):
        client = MagicMock()
        client.interactions.create.return_value = MagicMock(status='completed', output_text=json.dumps(data))
        result = m.ask_ai(self.question, 'test-key', 'test-model', client=client)
        client.interactions.create.assert_called_once()
        return result

    def test_each_answer_has_its_own_field(self):
        result = self.analyze(dict(supported=True, parts=[' is ', 'live']))
        self.assertEqual(result['parts'], ['is', 'live'])
        self.assertEqual(result['answer'], '1. is\n2. live')
        self.assertEqual(result['indices'], [])

    def test_refusal_and_incomplete_responses(self):
        self.assertFalse(self.analyze(dict(supported=False, parts=[]))['supported'])
        for parts in ([], ['is'], ['is',''], ['is','a\nb'], ['is',123], ['x'*501,'are']):
            with self.subTest(parts=parts), self.assertRaises(ValueError):
                self.analyze(dict(supported=True, parts=parts))

    def test_connection_does_not_invoke_the_model_or_acquire_the_gate(self):
        server = m.ThreadingHTTPServer(('127.0.0.1',0), m.Handler)
        self.addCleanup(server.server_close)
        server.token = 'example-code'
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        base = f'http://127.0.0.1:{server.server_port}'
        with patch.object(m,'ask_ai') as ai:
            with urllib.request.urlopen(base+'/health',timeout=3) as response:
                capabilities=json.load(response)['capabilities']
                self.assertIn('connection_check', capabilities)
                self.assertIn('gap_fields', capabilities)
            for code in ('', 'invalid'):
                request=urllib.request.Request(base+'/connection',headers={'Authorization':'Bearer '+code})
                with self.assertRaises(urllib.error.HTTPError) as result:
                    urllib.request.urlopen(request,timeout=3)
                self.assertEqual(result.exception.code,401)
                result.exception.close()
            request=urllib.request.Request(base+'/connection',headers={'Authorization':'Bearer '+server.token})
            with urllib.request.urlopen(request,timeout=3) as response:
                self.assertEqual(json.load(response),{'connected':True})
            ai.assert_not_called()

