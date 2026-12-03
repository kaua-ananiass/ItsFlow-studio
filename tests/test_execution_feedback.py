import json
import unittest
from unittest.mock import Mock,patch
import executar_automacao as motor


class ExecutionFeedbackTests(unittest.TestCase):
    def executor(self):
        e=motor.ExecutorAutomacao.__new__(motor.ExecutorAutomacao)
        e.contexto_execucao_alvo={'execution_monitor':{'left':-1920,'top':0,'width':1920,'height':1080}}
        e.posicionar_janela_monitor_execucao=Mock();e.preparar_retorno_chrome_desktop=Mock();e.analisar_com_cursor_flow=Mock()
        e.cancelamento_solicitado=Mock(return_value=False)
        return e

    def run_block(self,event,callback):
        e=self.executor();e._executar_evento_com_cursor=lambda *_:callback(e)
        with patch.dict(motor.os.environ,{'FLOWDETECT_EXECUTION_SURFACE':'1'}),patch.object(motor,'safe_print') as output:
            result=e.executar_evento(event)
        states=[json.loads(c.args[0].split('|',1)[1]) for c in output.call_args_list if c.args[0].startswith('EXECUTION_STATE|')]
        return result,states

    def test_found_block_stays_green_even_when_its_rule_stops_execution(self):
        event={'ordem':5,'tipo':'clicar_imagem','detalhes':{'nome':'Pesquisar','ao_sucesso':'parar','imagem':'imagens/pesquisar.png'}}
        result,states=self.run_block(event,lambda e:e.resultado_sucesso_evento(event))
        self.assertEqual(result['acao'],'parar');self.assertEqual([s['phase'] for s in states],['searching','found'])
        self.assertEqual(states[-1]['order'],5);self.assertEqual(states[-1]['monitor']['left'],-1920)
        self.assertEqual(states[-1]['image_ref'],'imagens/pesquisar.png')

    def test_missing_condition_stays_red_when_failure_rule_continues(self):
        event={'ordem':6,'tipo':'procurar_texto_ocr','detalhes':{'nome':'Mensagem','ao_nao_encontrar':'continuar'}}
        result,states=self.run_block(event,lambda e:e.resultado_falha_bloco_ocr(event,'Mensagem'))
        self.assertEqual(result['acao'],'continuar');self.assertEqual([s['phase'] for s in states],['searching','not_found'])

    def test_validation_is_amber_before_its_actual_recognition_result(self):
        event={'ordem':7,'tipo':'clicar_imagem','detalhes':{'sync_validation':True,'nome':'Conferir'}}
        _,states=self.run_block(event,lambda e:e.resultado_sucesso_evento(event))
        self.assertEqual([s['phase'] for s in states],['validation','found'])
        self.assertTrue(states[0]['validation'])

    def test_runtime_exception_reports_failure_without_swallowing_it(self):
        e=self.executor();e._executar_evento_com_cursor=Mock(side_effect=RuntimeError('fixture'))
        with patch.dict(motor.os.environ,{'FLOWDETECT_EXECUTION_SURFACE':'1'}),patch.object(motor,'safe_print') as output:
            with self.assertRaises(RuntimeError):e.executar_evento({'ordem':2,'tipo':'tecla'})
        self.assertIn('"phase": "failed"',output.call_args_list[-1].args[0])

    def test_probe_and_non_studio_runs_do_not_publish_execution_feedback(self):
        e=self.executor();event={'ordem':1,'tipo':'tecla'}
        with patch.dict(motor.os.environ,{'FLOWDETECT_EXECUTION_SURFACE':'0'}),patch.object(motor,'safe_print') as output:e.emitir_estado_bloco(event,'running')
        output.assert_not_called()
        e.modo_teste_reconhecimento=True
        with patch.dict(motor.os.environ,{'FLOWDETECT_EXECUTION_SURFACE':'1'}),patch.object(motor,'safe_print') as output:e.emitir_estado_bloco(event,'running')
        output.assert_not_called()


if __name__=='__main__':unittest.main()
