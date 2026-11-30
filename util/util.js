const DEFAULT_RANDOM_LEN = 32
const RANDOM_CHARS = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678'

function pad2(value) {
  return String(value).padStart(2, '0')
}

function randomString(len) {
  const size = len || DEFAULT_RANDOM_LEN
  let out = ''
  for (let i = 0; i < size; i++) {
    out += RANDOM_CHARS.charAt(Math.floor(Math.random() * RANDOM_CHARS.length))
  }
  return out
}

module.exports = {
  pad2,
  randomString,
}
