import sys,unittest,uuid,os
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str((Path(__file__).resolve().parents[1]/'server')))
import connection,windows_vault


class ConnectionTests(unittest.TestCase):
    def test_existing_code_is_reused(self):
        token='x'*43
        with patch.object(connection,'load',return_value=token),patch.object(connection,'save') as save:
            self.assertEqual(connection.connection_token(),(token,True));save.assert_not_called()
    def test_missing_code_is_generated_and_saved(self):
        with patch.object(connection,'load',return_value=None),patch.object(connection,'save') as save:
            token,persistent=connection.connection_token()
            self.assertTrue(persistent);self.assertGreaterEqual(len(token),43)
            save.assert_called_once_with(token,connection.TARGET)
            self.assertNotEqual(connection.TARGET,windows_vault.TARGET)
    def test_vault_failure_keeps_code_temporary(self):
        with patch.object(connection,'load',side_effect=OSError),patch.object(connection,'save') as save:
            self.assertFalse(connection.connection_token()[1]);save.assert_not_called()
        with patch.object(connection,'load',return_value=None),patch.object(connection,'save',side_effect=OSError):
            self.assertFalse(connection.connection_token()[1])
    @unittest.skipUnless(os.name=='nt','Windows only')
    def test_reuse_and_reset_in_native_test_entry(self):
        target='DuoAssistenteGemini/Test/Connection/'+uuid.uuid4().hex
        try:
            first=connection.connection_token(target)
            second=connection.connection_token(target)
            self.assertTrue(first[1]);self.assertEqual(first,second)
            windows_vault.forget(target)
            third=connection.connection_token(target)
            self.assertTrue(third[1]);self.assertNotEqual(first[0],third[0])
        finally:windows_vault.forget(target)


if __name__=='__main__':unittest.main()
