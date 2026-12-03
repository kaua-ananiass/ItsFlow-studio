import unittest
from unittest.mock import Mock, patch
import executar_automacao as motor


class ExecutionMonitorTests(unittest.TestCase):
    def setUp(self):
        self.executor=motor.ExecutorAutomacao.__new__(motor.ExecutorAutomacao)
        self.executor.contexto_execucao_alvo=self.executor.normalizar_contexto_execucao({
            'execution_monitor':{'left':-1920,'top':0,'width':1920,'height':1080,'primary':False,'logical_width':1536,'logical_height':864}})

    def test_capture_region_is_clipped_to_selected_negative_coordinate_monitor(self):
        self.assertEqual(self.executor.limitar_monitor_execucao(),(-1920,0,1920,1080))
        self.assertEqual(self.executor.limitar_monitor_execucao((-2000,-10,2500,1200)),(-1920,0,1920,1080))
        with self.assertRaisesRegex(RuntimeError,'fora da tela'):
            self.executor.limitar_monitor_execucao((10,10,300,200))

    def test_capture_only_sends_selected_region_to_screenshot_backend(self):
        self.executor._capturar_tela_sem_cursor=Mock(return_value=('image',-1920,0))
        self.assertEqual(self.executor.capturar_tela_pil(),('image',-1920,0))
        self.executor._capturar_tela_sem_cursor.assert_called_once_with((-1920,0,1920,1080))

    def test_click_outside_monitor_is_rejected_before_mouse_is_touched(self):
        with self.assertRaisesRegex(RuntimeError,'Clique bloqueado'):
            self.executor._enviar_cliques_tela(15,20,1,'left')

    def test_default_execution_keeps_original_region_and_context_metadata_reaches_chrome(self):
        self.assertEqual(self.executor.contexto_execucao_alvo['execution_monitor']['logical_width'],1536)
        self.executor.contexto_execucao_alvo={}
        self.assertIsNone(self.executor.limitar_monitor_execucao())
        self.assertEqual(self.executor.limitar_monitor_execucao((1,2,3,4)),(1,2,3,4))

    def test_invalid_screen_sizes_are_not_accepted(self):
        for width in (0,-1,100000):
            with self.assertRaises(ValueError):
                self.executor.normalizar_contexto_execucao({'execution_monitor':{'width':width,'height':1080}})

if __name__=='__main__':unittest.main()
