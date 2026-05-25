import * as OpenCC from 'opencc-js';
console.log(OpenCC);
try {
    const c = OpenCC.Converter({ from: 't', to: 's' });
    console.log('Converter works:', c('測試'));
} catch (e) {
    console.error('Error:', e);
}
