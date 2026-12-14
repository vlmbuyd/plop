const {execFile} = require('node:child_process');
const path = require('node:path');

function validateImage(image) {
  if (typeof image !== 'string' || image.length > 4_000_000 ||
      !image.startsWith('data:image/jpeg;base64,/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.slice(23))) {
    throw Error('사진을 확인해 주세요. 더 작은 이미지로 다시 시도해 주세요.');
  }
  return image.slice(23);
}

// Send bytes through stdin. Never write the source, filename or extracted text to disk.
function recognize(app, image) {
  const data = Buffer.from(validateImage(image), 'base64');
  const bin = app.isPackaged ? path.join(process.resourcesPath,'daru-dictation')
    : path.join(__dirname,'..','native','build','daru-dictation');
  return new Promise((resolve,reject) => {
    const child = execFile(bin, ['--read-image'], {timeout:20000, maxBuffer:128000}, (err,out) => {
      if (err) reject(Error('Mac에서 이미지를 읽지 못했어요.'));
      else resolve(out.trim());
    });
    child.stdin.on('error', () => reject(Error('이미지를 전달하지 못했어요.')));
    child.stdin.end(data);
  });
}
module.exports = {validateImage, recognize};
