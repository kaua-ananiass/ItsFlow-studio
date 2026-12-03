import copy
import unittest
from types import SimpleNamespace
from unittest.mock import patch
import gerenciar_roteiro as helper


class CompanionAutomationLibraryTests(unittest.TestCase):
    def test_preview_reads_saved_map_without_opening_copying_or_changing_active_draft(self):
        item={'id':'saved-b','nome':'Fluxo misto','categoria':'Chrome + Desktop'}
        payload={'eventos':[{'ordem':1,'id':'b1','tipo':'texto_livre','texto':'Cliente','sequencia':'principal','detalhes':{}},
                            {'ordem':2,'id':'b2','tipo':'tecla','teclas':['ENTER'],'sequencia':'principal','detalhes':{}}],
            'map_paths':[{'name':'Site','sequences':['principal'],'engine':'chrome','page_id':'1'},
                         {'name':'Arquivos','sequences':['arquivos'],'engine':'desktop'}]}
        before=copy.deepcopy(payload)
        with patch.object(helper,'carregar_biblioteca',return_value={'items':[item]}),patch.object(helper,'carregar_payload_da_automacao',return_value=payload) as read,patch.object(helper,'carregar_automacao_na_raiz') as open_project,patch.object(helper,'salvar_payload') as save,patch.object(helper,'definir_automacao_ativa') as activate:
            result=helper.comando_prever_automacao_assistente(SimpleNamespace(id='saved-b'))
            read.assert_called_once_with('saved-b');open_project.assert_not_called();save.assert_not_called();activate.assert_not_called()
        self.assertEqual(result['automation'],item)
        self.assertEqual([s['name'] for s in result['sections']],['Site','Arquivos'])
        self.assertEqual(result['sections'][0]['blocks'][0]['title'],'Cliente')
        self.assertEqual(result['sections'][1]['blocks'],[])
        self.assertEqual(result['sections'][0]['insertion']['edges'][0]['target'],2)
        self.assertEqual(payload,before);self.assertTrue(result['revision'])

    def test_unknown_id_cannot_read_an_arbitrary_path(self):
        with patch.object(helper,'carregar_biblioteca',return_value={'items':[]}),patch.object(helper,'carregar_payload_da_automacao') as read:
            with self.assertRaises(ValueError):helper.comando_prever_automacao_assistente(SimpleNamespace(id='../../other'))
            read.assert_not_called()

    def test_cli_dispatch_uses_the_read_only_preview_handler(self):
        args=helper.build_parser().parse_args(['automation-companion-preview','--id','saved'])
        self.assertEqual(args.id,'saved');self.assertIs(helper.COMANDOS[args.command],helper.comando_prever_automacao_assistente)


if __name__=='__main__':unittest.main()
