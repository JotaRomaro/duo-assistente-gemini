import sys,unittest,os,uuid
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str((Path(__file__).resolve().parents[1]/'server')))
import credentials,windows_vault

class CredentialsTests(unittest.TestCase):
    def test_environment_takes_priority(self):
        with patch.dict(os.environ,{'GEMINI_API_KEY':'fake-env'},clear=True),patch.object(credentials,'load') as load:
            self.assertEqual(credentials.read_key(prompt=False),'fake-env');load.assert_not_called()
    def test_saved_key_is_reused_without_dialog(self):
        with patch.dict(os.environ,{},clear=True),patch.object(credentials,'load',return_value='fake-saved'):
            self.assertEqual(credentials.read_key(prompt=False),'fake-saved')
    def test_missing_and_invalid_keys(self):
        with patch.dict(os.environ,{},clear=True),patch.object(credentials,'load',return_value=None):
            with self.assertRaises(ValueError):credentials.read_key(prompt=False)
        with patch.dict(os.environ,{'GEMINI_API_KEY':'fake key'},clear=True):
            with self.assertRaises(ValueError):credentials.read_key(prompt=False)
    @unittest.skipUnless(os.name=='nt','Windows only')
    def test_native_vault_with_temporary_fake_credential(self):
        target='DuoAssistenteGemini/Test/'+uuid.uuid4().hex
        try:
            self.assertIsNone(windows_vault.load(target))
            windows_vault.save('fake-key-for-local-test',target)
            self.assertEqual(windows_vault.load(target),'fake-key-for-local-test')
            windows_vault.forget(target)
            self.assertIsNone(windows_vault.load(target))
        finally:windows_vault.forget(target)

if __name__=='__main__':unittest.main()
