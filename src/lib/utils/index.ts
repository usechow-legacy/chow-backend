import * as crypto from 'crypto';

export const generateOTP = (length: number) => {
  let code = '';

  for (let i = 0; i < length; i++) {
    code += crypto.randomInt(10);
  }

  return code;
};

export const convertoBytesToMegabytes = (bytes: number) => {
  return bytes / 1024 / 1024;
};
