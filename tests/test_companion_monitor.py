import io
import json
import unittest
from unittest.mock import Mock,patch
import reconhecimento_worker as worker
import executar_automacao as motor


class CompanionMonitorTests(unittest.TestCase):
    def test_screen_uses_physical_negative_coordinates_and_clears_previous_ocr_cache(self):
        executor=Mock();executor._regiao_teste_monitor=None
        executor._cache_ocr_screenshot={'previous':'pixels'};executor._cache_ocr_curto={'previous':'match'}
        request={'monitor':{'left':-1920,'top':-200,'width':1920,'height':1080}}
        worker.configurar_monitor_teste(executor,request)
        self.assertEqual(executor._regiao_teste_monitor,(-1920,-200,1920,1080))
        self.assertEqual(request['area_personalizada'],{'x':-1920,'y':-200,'width':1920,'height':1080})
        self.assertEqual(request['modo_area_busca'],'custom_area');self.assertTrue(request['tela_inteira'])
        self.assertEqual(executor._cache_ocr_curto,{})
        self.assertEqual(executor.contexto_execucao_alvo['execution_monitor']['left'],-1920)

    def test_reused_worker_does_not_keep_previous_monitor(self):
        executor=Mock()
        worker.configurar_monitor_teste(executor,{'monitor':{'left':-1920,'top':0,'width':1920,'height':1080}})
        worker.configurar_monitor_teste(executor,{})
        self.assertIsNone(executor._regiao_teste_monitor);self.assertEqual(executor.contexto_execucao_alvo,{})

    def test_invalid_geometry_is_not_silently_changed_to_full_desktop(self):
        for monitor in ({'left':0,'top':0,'width':0,'height':1080},{'left':False,'top':0,'width':1920,'height':1080},'screen'):
            with self.subTest(monitor=monitor),self.assertRaises(ValueError):worker.configurar_monitor_teste(Mock(),{'monitor':monitor})

    def test_worker_passes_selected_bounds_to_the_real_recognition_entrypoint(self):
        executor=Mock();executor.testar_reconhecimento.return_value=True;output=io.StringIO()
        requests=[{'imagem':'ref.png','monitor':{'left':-1920,'top':0,'width':1920,'height':1080}}, {'imagem':'ref.png'}]
        stdin='\n'.join(json.dumps(r) for r in requests)+'\n__quit__\n'
        with patch.object(worker,'ExecutorAutomacao',return_value=executor),patch.object(worker,'ORIGINAL_STDOUT',output),patch.object(worker.sys,'argv',['worker']),patch.object(worker.sys,'stdin',io.StringIO(stdin)):
            worker.main()
        first,second=executor.testar_reconhecimento.call_args_list
        self.assertEqual(first.kwargs['area_personalizada']['x'],-1920)
        self.assertEqual(first.kwargs['modo_area_busca'],'custom_area')
        self.assertEqual(second.kwargs['area_personalizada'],{})
        self.assertTrue(json.loads(output.getvalue().splitlines()[0])['success'])

    def test_text_only_probe_passes_selected_screen_to_ocr_without_uia_or_clicks(self):
        executor=motor.ExecutorAutomacao.__new__(motor.ExecutorAutomacao)
        executor._regiao_teste_monitor=(-1920,0,1920,1080)
        executor.janela_alvo='';executor._desktop_bloco_sem_alvo=True
        executor.cancelamento_solicitado=lambda:False
        executor.localizar_texto_por_ocr_screenshot=Mock(return_value=[])
        executor.localizar_texto_por_uia=Mock(side_effect=AssertionError('UIA must not search another display'))
        with patch.object(executor,'resultado_falha_bloco_ocr',return_value={'acao':'parar'}):
            self.assertFalse(worker.testar_textos_sem_imagem(executor,{'texto_ocr_busca':'Pesquisar'}))
        self.assertEqual(executor.localizar_texto_por_ocr_screenshot.call_args.kwargs['region'],(-1920,0,1920,1080))


if __name__=='__main__':unittest.main()
