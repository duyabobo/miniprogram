const assert = require('assert')
const {
  CODE_CURSOR_HIDDEN,
  phoneReady,
  onlyDigits,
  codeCells,
  codeComplete,
  codeCursorIndex,
} = require('./phone_code_input')

assert.strictEqual(phoneReady('13800138000', 11), true)
assert.strictEqual(phoneReady('1380013800', 11), false)
assert.strictEqual(phoneReady('1380013800a', 11), false)
assert.strictEqual(phoneReady('', 11), false)
assert.strictEqual(phoneReady('13800138000', 0), false)

assert.strictEqual(onlyDigits('12a34', 4), '1234')
assert.strictEqual(onlyDigits('12a345', 4), '1234')
assert.strictEqual(onlyDigits('abcd', 4), '')
assert.strictEqual(onlyDigits('1234', 0), '1234')

assert.deepStrictEqual(codeCells('12', 4), ['1', '2', '', ''])
assert.deepStrictEqual(codeCells('1234', 4), ['1', '2', '3', '4'])
assert.deepStrictEqual(codeCells('12a9', 4), ['1', '2', '9', ''])
assert.deepStrictEqual(codeCells('', 4), ['', '', '', ''])
assert.deepStrictEqual(codeCells('12', 0), [])

assert.strictEqual(codeComplete('1234', 4), true)
assert.strictEqual(codeComplete('123', 4), false)
assert.strictEqual(codeComplete('12a4', 4), false)
assert.strictEqual(codeComplete('12345', 4), true)
assert.strictEqual(codeComplete('1234', 0), false)

assert.strictEqual(codeCursorIndex('', 4, false), CODE_CURSOR_HIDDEN)
assert.strictEqual(codeCursorIndex('', 4, true), 0)
assert.strictEqual(codeCursorIndex('12', 4, true), 2)
assert.strictEqual(codeCursorIndex('1234', 4, true), 3)
assert.strictEqual(codeCursorIndex('12', 0, true), CODE_CURSOR_HIDDEN)

console.log('phone_code_input.test.js ok')
