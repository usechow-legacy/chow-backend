export type APIKeyType = {
  randomNumber: number;
  timestamp: number;
  payload: any;
};

const b64decode = (str: string): string =>
  Buffer.from(str, 'base64').toString('binary');
const b64encode = (str: string): string =>
  Buffer.from(str, 'binary').toString('base64');

export class APIKey {
  readonly randomNumber: number;
  readonly timestamp: number;
  readonly payload: any;

  constructor({ payload }: APIKeyType) {
    this.randomNumber = Math.round(Math.random() * 15);
    this.timestamp = Date.now();
    this.payload = payload;
  }

  static encode(apiKey: APIKey): string {
    return (
      apiKey.randomNumber.toString(16) +
      apiKey.timestamp.toString(16) +
      '.' +
      b64encode(JSON.stringify(apiKey.payload))
    );
  }

  static decode(apiKey: string): APIKey {
    const randomNumber = Number.parseInt(apiKey[0], 16);
    const timestamp = Number.parseInt(apiKey.split('.')[0].substring(1));
    const payload = JSON.parse(b64decode(apiKey.split('.')[1]));

    return new APIKey({ randomNumber, timestamp, payload });
  }
}
