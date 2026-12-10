import json
import unittest
from unittest.mock import MagicMock

from test_server import m


class WordBankTests(unittest.TestCase):
    options = ['me','caro','ser','nem','Cozinhar','complicado','senão','sempre','deve','você','não']
    words = 'Cozinhar não deve ser caro nem complicado'.split()
    question = dict(type='translate', kind='tokens', family='wordBank',
                    text='Cooking should be neither expensive nor complicated.', options=options)

    def analyze(self, outputs, **changes):
        self.client=MagicMock()
        self.client.interactions.create.side_effect=[
            MagicMock(status='completed',output_text=r if isinstance(r,str) else json.dumps(r))
            for r in outputs]
        return m.ask_ai(dict(self.question,**changes),'fake','test',client=self.client)

    def test_screenshot(self):
        result=self.analyze([dict(supported=True,words=self.words)])
        self.assertEqual(result['indices'],[4,10,8,2,1,3,5])
        self.assertEqual(result['answer'],' '.join(self.words))
        call=self.client.interactions.create.call_args.kwargs
        self.assertEqual(json.loads(call['input'])['options'],self.options)
        self.assertEqual(call['response_format']['schema']['properties']['words']['items']['enum'],self.options)

    def test_duplicates_phrases_and_accents(self):
        result=self.analyze([dict(supported=True,words=['à','a','à','para que'])],
                            options=['a','à','para que','à'])
        self.assertEqual(result['indices'],[1,0,3,2])

    def test_installed_sdk_round_trip(self):
        import httpx2 as httpx
        from google import genai
        def respond(req):
            body=json.loads(req.content)
            allowed=body['response_format']['schema']['properties']['words']['items']['enum']
            self.assertEqual(allowed,self.options)
            content={'type':'text','text':json.dumps(dict(supported=True,words=self.words))}
            return httpx.Response(200,request=req,json={'id':'local','status':'completed',
                'model':'gemini-3.5-flash-lite','steps':[{'type':'model_output','content':[content]}]})
        transport=httpx.Client(transport=httpx.MockTransport(respond))
        with genai.Client(api_key='fake',http_options={'httpx_client':transport}) as client:
            result=m.ask_ai(self.question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(result['indices'],[4,10,8,2,1,3,5])

    def test_invalid_then_repaired_once(self):
        for bad in [dict(supported=True,words=['nem','nem']),dict(supported=True,words=['errado']),'bad json']:
            result=self.analyze([bad,dict(supported=True,words=self.words)],reviewTranslations=True)
            self.assertTrue(result['formatCorrected'])
            self.assertEqual(result['indices'],[4,10,8,2,1,3,5])
            self.assertEqual(self.client.interactions.create.call_count,2)

    def test_invalid_review_only_allows_manual_suggestion(self):
        good=dict(supported=True,words=self.words)
        bad=dict(supported=True,words=['nem','nem'])
        result=self.analyze([good,bad],reviewTranslations=True)
        self.assertTrue(result['manualReview'])
        self.assertFalse(result['translationReviewed'])
        self.assertEqual(result['answer'],' '.join(self.words))
        with self.assertRaises(ValueError):
            self.analyze([bad,bad],reviewTranslations=True)
        with self.assertRaises(ValueError):
            self.analyze([bad],secondOpinion=False)
        self.assertEqual(self.client.interactions.create.call_count,1)

    def test_review_refusal_does_not_present_first_answer(self):
        result=self.analyze([dict(supported=True,words=self.words),dict(supported=False,words=[])],
                            reviewTranslations=True)
        self.assertFalse(result['supported'])
        self.assertFalse(result.get('manualReview'))

    def test_retry_initial_refusal_with_the_supplied_bank(self):
        options=['se','chato','é','caro','difícil','Isto','nem','não','usar','exercitar','de']
        words='Isto não é caro nem difícil de usar'.split()
        refusal=dict(supported=False,words=[])
        result=self.analyze([refusal,dict(supported=True,answer=' '.join(words)+'.')],
                            text="It's neither expensive nor difficult to use.",options=options,reviewTranslations=True)
        self.assertEqual(result['indices'],[5,7,2,3,6,4,10,8])
        self.assertEqual(self.client.interactions.create.call_count,2)
        self.assertIn('answer',self.client.interactions.create.call_args.kwargs['response_format']['schema']['properties'])
        with self.assertRaises(ValueError):
            self.analyze([refusal,dict(supported=True,answer='Isso não é caro nem difícil de usar')],options=options)
        self.assertFalse(self.analyze([refusal],secondOpinion=False)['supported'])

    def test_manual_sentence_retry_bypasses_second_opinion_setting(self):
        result=self.analyze([dict(supported=True,answer=' '.join(self.words))],
                            sentenceRetry=True,secondOpinion=False,reviewTranslations=True)
        self.assertEqual(result['indices'],[4,10,8,2,1,3,5])
        self.assertTrue(result['manualReview'])
        self.assertEqual(self.client.interactions.create.call_count,1)

    def test_english_fitness_translation_fits_the_reported_bank(self):
        options=['in','confidence',"wasn't",'Our','and','more','shape','app','here','have','orange','you','helps','get']
        answer='Our app helps you get in shape and have more confidence'
        result=self.analyze([dict(supported=False,words=[]),dict(supported=True,answer=answer)],
                            text='O nosso app te ajuda a ficar em forma e ter mais confiança.',options=options)
        self.assertEqual(result['answer'],answer)
        self.assertEqual(result['indices'],[3,7,12,11,13,0,6,4,9,5,1])
