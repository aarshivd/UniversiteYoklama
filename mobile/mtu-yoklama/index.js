// crypto.getRandomValues polyfill — @noble/curves & @noble/hashes (DPoP key gen) için zorunlu.
// Bu IMPORT diğer her şeyden önce gelmeli — aksi halde uygulama crash etmez ama
// DPoP key üretimi sessizce fail eder ve mobile login "DPoP yok" hatası alır.
import 'react-native-get-random-values';
import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);
