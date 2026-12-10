import json
import unittest
from unittest.mock import MagicMock
from test_server import m

PASSAGE="This pan isn't just for wealthy chefs. Everyone can use it and cook like a professional! Cook for your friends and make great meals!"
STEM="This product…"
OPTIONS=['can fix your computer','will help you cook','is only for wealthy people']
QUESTION=dict(type='select',kind='choice',family='reading',text=PASSAGE,options=OPTIONS,
              structured=dict(instruction='Leia e responda:',prompt=PASSAGE+'\n'+STEM,context=PASSAGE+STEM))


class ReadingTests(unittest.TestCase):
    def solve(self, outputs, question=QUESTION):
        self.client=MagicMock()
        self.client.interactions.create.side_effect=[
            MagicMock(status='completed',output_text=json.dumps({'choice':value})) for value in outputs]
        decision=MagicMock()
        result=m.ask_ai(question,'fake','test',client=self.client,decision_client=decision)
        decision.decisions.create.assert_not_called()
        return result

    def test_reading_pan(self):
        answer=self.solve([2])
        self.assertEqual(answer['answer'],OPTIONS[1])
        self.assertEqual(answer['indices'],[1])
        body=json.loads(self.client.interactions.create.call_args.kwargs['input'])
        self.assertEqual((body['text'],body['question'],body['options']),(PASSAGE,STEM,OPTIONS))

    def test_order(self):
        answer=self.solve([3],dict(QUESTION,options=[OPTIONS[2],OPTIONS[0],OPTIONS[1]]))
        self.assertEqual(answer['answer'],OPTIONS[1])
        self.assertEqual(answer['indices'],[2])

    def test_abstention_and_invalid_output(self):
        for first in [0,4,True,'2']:
            answer=self.solve([first,2])
            self.assertEqual(answer['indices'],[1])
            self.assertTrue(answer['fallback'])
        self.assertFalse(self.solve([0,0])['supported'])
        self.assertFalse(self.solve([0],dict(QUESTION,secondOpinion=False))['supported'])
        self.assertEqual(self.client.interactions.create.call_count,1)

    def test_preserve_context_when_prompt_is_only_stem(self):
        self.solve([1],dict(QUESTION,structured={'prompt':STEM,'context':PASSAGE}))
        body=json.loads(self.client.interactions.create.call_args.kwargs['input'])
        self.assertEqual(body['text'],PASSAGE)
        self.assertEqual(body['prompt'],STEM)
