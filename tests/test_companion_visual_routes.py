import copy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import chrome_demonstration as demo
import desktop_assistant as assistant
import gerenciar_roteiro as helper


class VisualRoutesTests(unittest.TestCase):
    def payload(self):
        return {'eventos':[
            {'ordem':1,'id':'found-id','sequencia':'principal','tipo':'texto_livre','texto':'Sucesso','detalhes':{}},
            {'ordem':2,'id':'missing-id','sequencia':'outra','tipo':'texto_livre','texto':'Alternativa','detalhes':{}}]}

    def event(self,ocr=False,kind='desktop_validation'):
        return dict(kind=kind,label='Validar aviso',description='Escolher caminho',confirmed=True,requires_confirmation=True,
            source='selection',image=assistant.encode_image(Image.new('RGB',(100,60),'white')),
            recognition='ocr' if ocr else 'image',text='Aviso' if ocr else '',
            on_success='ir_para_bloco',success_target={'order':1,'id':'found-id'},
            on_failure='ir_para_bloco',failure_target={'order':2,'id':'missing-id'})

    def imported(self,event):
        payload=self.payload();saved=[]
        helper.normalizar_eventos(payload)
        request=dict(session_id='12345678-1234-1234-1234-123456789abc',revision=helper.contexto_chatgpt(payload)['revision'],
            engine='desktop',target_section='__new__',events=[event])
        def save(p):
            helper.normalizar_eventos(p)
            saved.append(copy.deepcopy(p))
        with tempfile.TemporaryDirectory() as folder,patch.object(helper,'PASTA_IMAGENS',Path(folder)/'images'),patch.object(helper,'salvar_e_retornar',side_effect=save):
            demo.import_demo(helper,payload,request)
        self.assertEqual(saved[0]['eventos'][:2],payload['eventos'])
        return saved[0]['eventos'][2:]

    def test_image_routes_keep_existing_block_numbers_after_import_renumbering(self):
        block=self.imported(self.event())[0]
        self.assertEqual(block['ordem'],3)
        self.assertEqual(block['detalhes']['ao_sucesso'],'ir_para_bloco')
        self.assertEqual(block['detalhes']['bloco_sucesso'],1)
        self.assertEqual(block['detalhes']['bloco_nao_encontrar'],2)
        from executar_automacao import ExecutorAutomacao
        executor=ExecutorAutomacao.__new__(ExecutorAutomacao)
        with patch.object(executor,'cancelamento_solicitado',return_value=False):result=executor.resultado_sucesso_evento(block)
        self.assertEqual(result['acao'],'ir_para_bloco')
        self.assertEqual(str(result['bloco']),'1')

    def test_ocr_routes_override_individual_target_rules_and_preserve_clicks(self):
        block=self.imported({**self.event(True,'desktop_click'),'clicks':2})[0]
        layout=block['detalhes']['ocr_target_layouts'][0]
        self.assertEqual(layout['action'],'clicar_ir_para_bloco');self.assertEqual(layout['block'],1)
        self.assertEqual(layout['failureAction'],'ir_para_bloco');self.assertEqual(layout['failureBlock'],2)
        self.assertEqual(layout['clicks'],2)
        from executar_automacao import ExecutorAutomacao
        rule=ExecutorAutomacao.__new__(ExecutorAutomacao).acao_individual_ocr_configurada({'ocr_target_individual':True,'ocr_target_action':layout})
        self.assertEqual(str(rule['bloco']),'1')

    def test_field_is_filled_before_success_jump_and_failure_skips_typing(self):
        recognition,text=self.imported({**self.event(True,'desktop_text'),'value':'Cliente'})
        self.assertEqual(recognition['detalhes']['ao_sucesso'],'continuar')
        self.assertEqual(recognition['detalhes']['bloco_nao_encontrar'],2)
        self.assertEqual(text['detalhes']['bloco_sucesso'],1)

    def test_removed_or_replaced_destination_rejected_before_copy_or_save(self):
        for target in ({'order':99,'id':'absent'},{'order':1,'id':'other-id'},{'order':True,'id':'found-id'}):
            with self.subTest(target=target),patch.object(helper,'salvar_e_retornar') as save,patch.object(helper,'mesclar_caminho_mapa') as merge:
                payload=self.payload()
                with self.assertRaises(ValueError):
                    demo.import_demo(helper,payload,dict(session_id='12345678-1234-1234-1234-123456789abc',engine='desktop',revision=helper.contexto_chatgpt(payload)['revision'],events=[{**self.event(),'success_target':target}]))
                save.assert_not_called();merge.assert_not_called()

    def test_recorder_round_trip_validates_both_routes_and_clears_disconnected_target(self):
        with tempfile.TemporaryDirectory() as folder:
            config={'session_path':str(Path(folder)/'draft.json'),'automation':{'id':'test'},'revision':'r',
                'sections':demo.section_context(helper,self.payload())['sections']}
            recorder=assistant.Recorder(config,lambda _:None)
            recorder.draft.append({**self.event(),'confirmed':False})
            recorder.command({'op':'confirm',**self.event()})
            self.assertEqual(assistant.Draft(config).current()['failure_target']['id'],'missing-id')
            recorder.command({'op':'edit','on_failure':'parar'})
            self.assertNotIn('failure_target',recorder.draft.current())
            with self.assertRaisesRegex(ValueError,'destino'):recorder.command({'op':'edit','on_failure':'ir_para_bloco','failure_target':{'order':2,'id':'changed'}})


if __name__=='__main__':unittest.main()
