import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comoInstalar, PASOS, yaInstalada } from '../public/assets/js/instalar.js'

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipadNuevo: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Safari/537.36',
  firefox: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Tab A9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  chromePc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  firefoxPc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
}

test('reconoce el aparato por el navegador', () => {
  assert.equal(comoInstalar({ ua: UA.iphone }), 'ios')
  assert.equal(comoInstalar({ ua: UA.samsung }), 'samsung')
  assert.equal(comoInstalar({ ua: UA.firefox }), 'firefox')
  assert.equal(comoInstalar({ ua: UA.chromeAndroid }), 'android')
  assert.equal(comoInstalar({ ua: UA.chromePc, plataforma: 'Win32' }), 'escritorio')
  assert.equal(comoInstalar({ ua: UA.firefoxPc, plataforma: 'Win32' }), 'escritorio')
})

test('el iPad nuevo dice ser una Mac: se lo reconoce por la pantalla tactil', () => {
  assert.equal(comoInstalar({ ua: UA.ipadNuevo, plataforma: 'MacIntel', toques: 5 }), 'ios')
  assert.equal(comoInstalar({ ua: UA.ipadNuevo, plataforma: 'MacIntel', toques: 1 }), 'escritorio')
  assert.equal(comoInstalar({ ua: UA.ipadNuevo, plataforma: 'MacIntel', toques: 0 }), 'escritorio')
  assert.equal(comoInstalar({ ua: UA.ipadNuevo, plataforma: 'Win32', toques: 5 }), 'escritorio')
})

test('cada aparato tiene sus pasos, sin rayas ni comillas curvas', () => {
  for (const clave of ['ios', 'samsung', 'firefox', 'android', 'escritorio']) {
    const pasos = PASOS[clave]
    assert.ok(pasos.length >= 2, clave)
    for (const p of pasos) assert.doesNotMatch(p, new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d) + ']'))
  }
})

test('ya instalada si se abrio desde el icono', () => {
  assert.equal(yaInstalada({ standalone: false }), false)
  assert.equal(yaInstalada({ standalone: true }), true)
  assert.equal(yaInstalada({ standalone: false, iosStandalone: true }), true)
})
