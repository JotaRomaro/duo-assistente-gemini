import importlib.util
import json
from pathlib import Path
import sys
import threading
import unittest
import urllib.request
import urllib.error
from unittest.mock import patch, MagicMock

folder=(Path(__file__).resolve().parents[1]/'server')
sys.path.insert(0,str(folder))
spec=importlib.util.spec_from_file_location('duo_recreated',folder/'server.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
exercise={'type':'select','kind':'choice','text':'lotado','options':['crowded','join']}
answer={'supported':True,'answer':'crowded','explanation':'Significa lotado.','indices':[0]}


class DuoTests(unittest.TestCase):
    def assert_text_response(self,result,expected):
        self.assertEqual(result['answer'],expected['answer'])
        self.assertEqual(result['indices'],expected['indices'])
        self.assertEqual(result['explanation'],'')
        self.assertEqual(result['engine'],'interactions')

    def test_full_translation_does_not_send_an_artificial_gap(self):
        question={'type':'translate','kind':'text','text':'Escreva em inglês: Eu amo frutas! [LACUNA]','options':[],
                  'structured':{'instruction':'Escreva em inglês:','prompt':'','context':'Eu amo frutas! [LACUNA]'},'family':'translation'}
        client=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'I love fruit!','indices':[]}))
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(result['answer'],'I love fruit!')
        payload=json.loads(client.interactions.create.call_args.kwargs['input'])
        self.assertEqual(payload['structured']['prompt'],'Eu amo frutas!')
        self.assertEqual(payload['structured']['context'],'Eu amo frutas!')
        self.assertEqual(question['structured']['context'],'Eu amo frutas! [LACUNA]')
        gap=dict(question,family='gaps',responseMode='gap',template='I love [LACUNA]!')
        self.assertIn('[LACUNA]',json.loads(m.model_input(gap))['structured']['context'])

    def test_retry_metadata_distinguishes_overload_rate_and_daily_quota(self):
        from google.genai import errors
        overload=errors.APIError(503,{'error':{'message':'high demand'}})
        status,payload=m.provider_error(overload,'fake')
        self.assertEqual(status,503);self.assertTrue(payload['retryable'])
        limited=errors.APIError(429,{'error':{'message':'Rate limit exceeded: 15 requests per minute. Please retry in 12s'}})
        status,payload=m.provider_error(limited,'fake')
        self.assertEqual(status,429);self.assertTrue(payload['retryable']);self.assertEqual(payload['retryAfterSeconds'],12)
        for text in ['Quota RequestsPerDay exceeded','credit_balance_exhausted','daily limit reached']:
            _,payload=m.provider_error(errors.APIError(429,{'error':{'message':text}}),'fake')
            self.assertFalse(payload['retryable'])
        _,payload=m.provider_error(errors.APIError(403,{'error':{'message':'fake key denied'}}),'fake')
        self.assertFalse(payload['retryable']);self.assertNotIn('fake',payload['error'])

    def test_structured_conversation_uses_one_generation_and_no_duplicate_text(self):
        question={'type':'select','kind':'choice','family':'conversation','text':'legacy flattened text',
                  'structured':{'instruction':'Complete a conversa:','prompt':'Hurry, kick it to me!','context':'Falante 1: Hurry, kick it to me! Falante 2:'},
                  'options':["No, he's sleeping on the couch.","Sorry, I can't kick a ball very far."]}
        self.assertTrue(m.valid_exercise(question))
        self.assertFalse(m.valid_exercise(dict(question,structured={'prompt':123})))
        client=MagicMock();decision=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':question['options'][1],'indices':[1]}))
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)
        self.assertEqual(result['indices'],[1]);decision.decisions.create.assert_not_called()
        payload=json.loads(client.interactions.create.call_args.kwargs['input'])
        self.assertEqual(payload['structured']['prompt'],'Hurry, kick it to me!')
        self.assertNotIn('text',payload)
        self.assertEqual(client.interactions.create.call_count,1)

    def test_explicit_templates_work_without_screenshots(self):
        for mode,template in [('gap_tokens','Yes, [LACUNA] well.'),('gap_order','[LACUNA] a friend! [LACUNA] go alone.')]:
            data={'type':'cloze','kind':'tokens','responseMode':mode,'text':'Complete','options':['a','b'],'template':template}
            self.assertTrue(m.valid_exercise(data))
            self.assertFalse(m.valid_exercise(dict(data,template='No blank')))

    def test_uncertain_choice_gets_one_fallback_with_remaining_budget(self):
        client=MagicMock();decision=MagicMock()
        decision.decisions.create.return_value.answers={'answer':MagicMock(type='choice',choice='unknown',confidence=.95)}
        question={'type':'select','kind':'choice','text':'Complete a conversa: Hurry, kick it to me!',"options":["No, he's sleeping on the couch.","Sorry, I can't kick a ball very far."]}
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'placeholder','indices':[1]}))
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)
        self.assertTrue(result['fallback']);self.assertEqual(result['answer'],question['options'][1]);self.assertEqual(result['indices'],[1])
        self.assertEqual(client.interactions.create.call_count,1)
        self.assertLessEqual(client.interactions.create.call_args.kwargs['timeout'],45)
        client.reset_mock()
        self.assertFalse(m.ask_ai(dict(question,secondOpinion=False),'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)['supported'])
        client.interactions.create.assert_not_called()
        with patch.object(m.time,'monotonic',side_effect=[0,44.5]):
            self.assertFalse(m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)['supported'])
        client.interactions.create.assert_not_called()
        decision.decisions.create.side_effect=RuntimeError('quota')
        with self.assertRaisesRegex(RuntimeError,'quota'):
            m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)
        client.interactions.create.assert_not_called()

    def test_model_pattern_orders_several_words_in_one_gap(self):
        import base64
        question={'type':'cloze','kind':'tokens','responseMode':'gap_tokens','text':'Siga o modelo: Yes, Anna can run very fast. Yes, ___ well.',
                  'options':['swim','can','Ben'],'image':{'mime_type':'image/jpeg','data':base64.b64encode(b'\xff\xd8\xfftest\xff\xd9').decode()}}
        self.assertTrue(m.valid_exercise(question))
        without=dict(question);without.pop('image');self.assertFalse(m.valid_exercise(without))
        client=MagicMock();decision=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Ben can swim','indices':[2,1,0]}))
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)
        self.assertEqual(result['indices'],[2,1,0]);decision.decisions.create.assert_not_called()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Ben can swim','indices':[2,0]}))
        with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)

    def test_pairs_require_every_index_once(self):
        question={'type':'select','kind':'tokens','responseMode':'pairs','text':'Combine os pares','options':['ladrão','atleta','athlete','robber']}
        self.assertTrue(m.valid_exercise(question))
        self.assertFalse(m.valid_exercise(dict(question,options=['ladrão','robber','athlete'])))
        client=MagicMock();decision=MagicMock()
        for indices,valid in [([0,3,1,2],True),([0,3],False),([0,3,0,2],False)]:
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'ladrão ↔ robber; atleta ↔ athlete','indices':indices}))
            if valid:
                self.assertEqual(m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)['indices'],indices)
                decision.decisions.create.assert_not_called()
            else:
                with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)

    def test_multiple_gaps_use_ordered_generation(self):
        import base64
        question={'type':'cloze','kind':'tokens','responseMode':'gap_order','text':'Complete os espaços vazios: a friend! go alone.',"options":["Don't","Invite"],
                  'image':{'mime_type':'image/jpeg','data':base64.b64encode(b'\xff\xd8\xfftest\xff\xd9').decode()}}
        self.assertTrue(m.valid_exercise(question))
        without=dict(question);without.pop('image')
        self.assertFalse(m.valid_exercise(without))
        client=MagicMock();decision=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':"Invite Don't",'indices':[1,0]}))
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client,decision_client=decision)
        self.assertEqual(result['indices'],[1,0]);decision.decisions.create.assert_not_called()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Invite','indices':[1]}))
        with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)

    def test_image_payload_and_validation(self):
        import base64
        image={'mime_type':'image/jpeg','data':base64.b64encode(b'\xff\xd8\xfftest\xff\xd9').decode()}
        visual=dict(exercise,image=image)
        self.assertTrue(m.valid_exercise(visual))
        self.assertFalse(m.valid_exercise(dict(exercise,image={'mime_type':'image/jpeg','data':'not base64'})))
        self.assertFalse(m.valid_exercise(dict(exercise,image={'mime_type':'image/png','data':image['data']})))
        client=MagicMock()
        client.decisions.create.return_value.answers={'answer':MagicMock(type='choice',choice='option_000',confidence=.98)}
        m.choose_answer(visual,'fake',client)
        payload=client.decisions.create.call_args.kwargs['input']
        self.assertEqual(payload[1],dict(type='image',**image))
        self.assertNotIn('image',json.loads(payload[0]['text']))
        self.assertNotIn('options',json.loads(payload[0]['text']))
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(answer))
        m.ask_ai(visual,'fake','gemini-3.5-flash-lite',client=client,use_decisions=False)
        self.assertEqual(client.interactions.create.call_args.kwargs['input'][1],dict(type='image',**image))

    def test_token_answer_must_match_indices(self):
        question={'type':'translate','kind':'tokens','text':"Let's go inside now!",'options':['Vamos','para','dentro','agora','compre']}
        client=MagicMock()
        for indices,valid in [([0,1,2,3],True),([0,2,3],False)]:
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Vamos para dentro agora!','indices':indices}))
            if valid:
                self.assertEqual(m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)['indices'],indices)
            else:
                result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
                self.assertEqual(result['indices'],[0,1,2,3]);self.assertTrue(result['indicesRebuilt'])

    def test_semantic_review_replaces_a_valid_but_wrong_translation(self):
        options=['O','app','ajuda','te','ficar','em','forma','criando','semanais','objetivos','nosso','cabelo','pessoalmente','suficiente','a']
        question={'type':'translate','kind':'tokens','text':'Our app helps you get in shape by creating weekly goals.','options':options,'reviewTranslations':True}
        bad=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':[0,1,2,3,4,5,6,7,8,9]}))
        good=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':[0,10,1,3,2,14,4,5,6,7,9,8]}))
        client=MagicMock();client.interactions.create.side_effect=[bad,good]
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(result['answer'],'O nosso app te ajuda a ficar em forma criando objetivos semanais')
        self.assertTrue(result['translationReviewed']);self.assertEqual(client.interactions.create.call_count,2)
        client.reset_mock();client.interactions.create.side_effect=[bad,MagicMock(status='incomplete',output_text='')]
        with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        client.reset_mock();client.interactions.create.side_effect=[good]
        result=m.ask_ai(dict(question,reviewTranslations=False),'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(client.interactions.create.call_count,1);self.assertFalse(result['translationReviewed'])

    def test_word_bank_invalid_selection_gets_only_one_review(self):
        question={'type':'translate','kind':'tokens','text':'This material neither tears nor loses its color.',
                  'options':['nem','nenhum','rasga','perde','material','não','vai','cor','Este','confio','a','ricas']}
        bad=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':[8,4,0,2,0,3,10,7]}))
        good=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':[8,4,5,2,0,3,10,7]}))
        client=MagicMock();client.interactions.create.side_effect=[bad,good]
        result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(result['answer'],'Este material não rasga nem perde a cor')
        self.assertTrue(result['formatCorrected']);self.assertEqual(client.interactions.create.call_count,2)
        self.assertLessEqual(client.interactions.create.call_args.kwargs['timeout'],45)
        self.assertIn('seleção anterior',client.interactions.create.call_args.kwargs['input'])
        client.reset_mock();client.interactions.create.side_effect=[bad,bad]
        with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(client.interactions.create.call_count,2)
        client.reset_mock();client.interactions.create.side_effect=[bad]
        with self.assertRaises(ValueError):m.ask_ai(dict(question,secondOpinion=False),'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(client.interactions.create.call_count,1)

    def test_word_bank_can_return_only_available_indices(self):
        cases=[(['doloroso','O','nem','à','permitir','tratamento','caro','não','para','é','roncar'],[1,5,7,9,0,2,6],'O tratamento não é doloroso nem caro'),
               (['material','a','melhorar','Este','cor','nem','perde','energia','rasga','para que','não'],[3,0,10,8,5,6,1,4],'Este material não rasga nem perde a cor')]
        client=MagicMock()
        for options,indices,expected in cases:
            question={'type':'translate','kind':'tokens','text':'Escreva em português','options':options}
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':indices}))
            result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
            self.assertEqual(result['answer'],expected);self.assertEqual(result['indices'],indices)
            schema=client.interactions.create.call_args.kwargs['response_format']['schema']
            self.assertNotIn('answer',schema['properties'])
            self.assertEqual(schema['properties']['indices']['items']['enum'],list(range(len(options))))
            self.assertFalse(schema['additionalProperties'])
        for indices in [[0,0],[99],['1']]:
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'indices':indices}))
            with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)

    def test_word_bank_rebuilds_bad_indices_only_from_available_words(self):
        options=['maravilhosa','três','com','te','dá','olá','desejaria','quanto','Isto','xícaras','tanta','café','energia','de']
        question={'type':'translate','kind':'tokens','family':'wordBank','text':'It gives you as much energy as three cups of coffee!','options':options}
        expected=[8,3,4,10,12,7,1,9,13,11]
        client=MagicMock()
        for indices in [[i+1 for i in expected],expected[:-1]+[13],[]]:
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Isto te dá tanta energia quanto três xícaras de café!','indices':indices}))
            result=m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
            self.assertEqual(result['indices'],expected);self.assertTrue(result['indicesRebuilt'])
        payload=json.loads(client.interactions.create.call_args.kwargs['input'])
        self.assertEqual(payload['options'][8],{'index':8,'text':'Isto'})
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps({'supported':True,'answer':'Isto te dá muita energia','indices':[8,3,4,12]}))
        with self.assertRaises(ValueError):m.ask_ai(question,'fake','gemini-3.5-flash-lite',client=client)
        self.assertEqual(m.indices_for_answer('a b c',['a b','a','b c']),[1,2])
        self.assertIsNone(m.indices_for_answer('a b a',['a','b']))
        self.assertEqual(m.indices_for_answer('I want to be rich',['I','want to be','rich']),[0,1,2])

    def test_decision_maps_ids_to_original_position(self):
        gap={'type':'cloze','kind':'tokens','responseMode':'gap_choice','text':'I want to go ___ over there.','options':['sweeping','understanding','preferring','swimming']}
        client=MagicMock()
        client.decisions.create.return_value.answers={'answer':MagicMock(type='choice',choice='option_003',confidence=.92)}
        result=m.ask_ai(gap,'test-key','gemini-3.5-flash-lite',decision_client=client)
        self.assertEqual(result['answer'],'swimming')
        self.assertEqual(result['indices'],[3])
        self.assertEqual(result['engine'],'decision')
        client.interactions.create.assert_not_called()
        kwargs=client.decisions.create.call_args.kwargs
        self.assertEqual(kwargs['model'],'gemini-decision-1')
        self.assertIn('unknown',kwargs['questions']['answer']['criteria'])

    def test_decision_uncertainty_does_not_guess(self):
        for chosen,confidence in [('unknown',.9),('option_000',.2)]:
            client=MagicMock()
            client.decisions.create.return_value.answers={'answer':MagicMock(type='choice',choice=chosen,confidence=confidence)}
            result=m.choose_answer(exercise,'test-key',client)
            self.assertFalse(result['supported'])
            self.assertEqual(result['indices'],[])

    def test_ordering_stays_on_interactions(self):
        ordering={'type':'translate','kind':'tokens','text':'Translate cat.','options':['a','cat']}
        client=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(dict(answer,answer='a cat',indices=[0,1])))
        decision=MagicMock()
        result=m.ask_ai(ordering,'test-key','gemini-3.5-flash-lite',client=client,decision_client=decision)
        decision.decisions.create.assert_not_called()
        self.assertEqual(result['engine'],'interactions')
        self.assertEqual(client.interactions.create.call_args.kwargs['generation_config']['thinking_level'],'low')
        m.ask_ai(dict(ordering,carefulTranslation=False),'test-key','gemini-3.5-flash-lite',client=client)
        self.assertEqual(client.interactions.create.call_args.kwargs['generation_config']['thinking_level'],'minimal')

    def test_fast_generation_reuses_supplied_client(self):
        client=MagicMock()
        client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(answer))
        with patch.object(m.genai,'Client') as factory:
            m.ask_ai(exercise,'test-key','gemini-4-hydrogen',client=client,use_decisions=False)
            factory.assert_not_called()
            self.assertEqual(client.interactions.create.call_args.kwargs['generation_config']['thinking_level'],'low')
    def test_clickable_gap_single_selection(self):
        gap={'type':'cloze','kind':'tokens','responseMode':'gap_choice','text':'I want to go ___ over there.','options':['sweeping','understanding','preferring','swimming']}
        self.assertTrue(m.valid_exercise(gap))
        self.assertFalse(m.valid_exercise(dict(gap,options=[])))
        with patch.object(m.genai,'Client') as factory:
            client=factory.return_value.__enter__.return_value
            response=dict(answer,answer='swimming',indices=[3])
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(response))
            self.assert_text_response(m.ask_ai(gap,'test-key','gemini-4-hydrogen',use_decisions=False),response)
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(dict(response,indices=[0,3])))
            with self.assertRaises(ValueError):m.ask_ai(gap,'test-key','gemini-4-hydrogen',use_decisions=False)

    def test_gap_context_and_short_answer(self):
        gap={'type':'cloze','kind':'text','responseMode':'gap','template':'The map is [LACUNA].','text':'O mapa está lá dentro.','options':[]}
        self.assertTrue(m.valid_exercise(gap))
        self.assertFalse(m.valid_exercise(dict(gap,template='No blank here')))
        self.assertFalse(m.valid_exercise(dict(gap,template='[LACUNA] [LACUNA]')))
        with patch.object(m.genai,'Client') as factory:
            client=factory.return_value.__enter__.return_value
            response=dict(answer,answer='in there',indices=[])
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(response))
            self.assert_text_response(m.ask_ai(gap,'test-key','gemini-4-hydrogen'),response)
            self.assertIn('SOMENTE o trecho',client.interactions.create.call_args.kwargs['system_instruction'])
            self.assertEqual(json.loads(client.interactions.create.call_args.kwargs['input'])['template'],'The map is [LACUNA].')

    def test_sdk_response_and_contract(self):
        with patch.object(m.genai,'Client') as factory:
            client=factory.return_value.__enter__.return_value
            client.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(answer))
            self.assert_text_response(m.ask_ai(exercise,'test-key','gemini-4-hydrogen',use_decisions=False),answer)
            kwargs=client.interactions.create.call_args.kwargs
            self.assertEqual(kwargs['model'],'gemini-4-hydrogen')
            self.assertFalse(kwargs['store'])
            self.assertEqual(kwargs['response_format']['mime_type'],'application/json')

    def test_out_of_range_answer_rejected(self):
        with patch.object(m.genai,'Client') as factory:
            factory.return_value.__enter__.return_value.interactions.create.return_value=MagicMock(status='completed',output_text=json.dumps(dict(answer,indices=[100])))
            with self.assertRaises(ValueError):m.ask_ai(exercise,'test-key','test-model',use_decisions=False)

    def test_http_auth_and_response(self):
        server=m.ThreadingHTTPServer(('127.0.0.1',0),m.Handler)
        server.token='test-token';server.api_key='test-key';server.model='test-model';server.gate=threading.Lock()
        server.answer_cache=m.OrderedDict()
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        url=f'http://127.0.0.1:{server.server_port}/solve'
        try:
            with urllib.request.urlopen(f'http://127.0.0.1:{server.server_port}/health') as health:
                info=json.load(health)
                self.assertEqual(info['version'],m.VERSION)
                self.assertIn('gap_choice',info['capabilities'])
                self.assertNotIn('test-key',json.dumps(info))
            with self.assertRaises(urllib.error.HTTPError) as response:urllib.request.urlopen(urllib.request.Request(url,data=b'{}'))
            self.assertEqual(response.exception.code,401);response.exception.close()
            with patch.object(m,'ask_ai',return_value=answer) as ask:
                req=urllib.request.Request(url,data=json.dumps(exercise).encode(),headers={'Authorization':'Bearer test-token'})
                with urllib.request.urlopen(req) as response:
                    result=json.load(response)
                    self.assertEqual(result['answer'],answer['answer'])
                    self.assertFalse(result['cached'])
                with urllib.request.urlopen(req) as response:self.assertTrue(json.load(response)['cached'])
                self.assertEqual(ask.call_count,1)
                reordered=dict(exercise,options=list(reversed(exercise['options'])))
                req2=urllib.request.Request(url,data=json.dumps(reordered).encode(),headers={'Authorization':'Bearer test-token'})
                with urllib.request.urlopen(req2) as response:self.assertFalse(json.load(response)['cached'])
                self.assertEqual(ask.call_count,2)
            gap={'type':'cloze','kind':'tokens','responseMode':'gap_choice','text':'I want to go ___ over there.','options':['swimming','understanding','sweeping','preferring']}
            with patch.object(m,'ask_ai',return_value=dict(answer,answer='swimming',indices=[0])) as ask:
                req=urllib.request.Request(url,data=json.dumps(gap).encode(),headers={'Authorization':'Bearer test-token'})
                with urllib.request.urlopen(req) as response:self.assertEqual(json.load(response)['indices'],[0])
                self.assertEqual(ask.call_args.args[0]['responseMode'],'gap_choice')
        finally:server.shutdown();server.server_close();thread.join()

    def test_secret_redacted(self):
        self.assertNotIn('test-key',m.safe_error(ValueError('test-key invalid'),'test-key'))


if __name__=='__main__':unittest.main()
