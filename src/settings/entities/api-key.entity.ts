const b64decode = (str: string): string =>
  Buffer.from(str, 'base64').toString('binary');
const b64encode = (str: string): string =>
  Buffer.from(str, 'binary').toString('base64');

export enum ApiKeyType {
  SYSTEM = 'system',
  USER = 'user',
}

export class APIKey {
  constructor(
    readonly randomNumber: number,
    readonly timestamp: number,
    readonly payload: any,
  ) {}

  /**
   * Create a new `APIKey` object
   * @param payload The payload of the token
   * @returns The `APIKey` object
   */
  static create(payload: any) {
    return new APIKey(Math.round(Math.random() * 15), Date.now(), payload);
  }

  /**
   * Encode the object `apiKey`.
   * @param apiKey The `APIKey` object
   * @returns The API key token
   */
  static encode(apiKey: APIKey): string {
    return (
      apiKey.randomNumber.toString(16) +
      apiKey.timestamp.toString(16) +
      '.' +
      b64encode(JSON.stringify(apiKey.payload))
    );
  }

  /**
   * Decode the object `apiKey`.
   * @param apiKey The API key token
   * @returns The `APIKey` object
   */
  static decode(apiKey: string): APIKey {
    const randomNumber = Number.parseInt(apiKey[0], 16);
    const timestamp = Number.parseInt(apiKey.split('.')[0].substring(1));
    const payload = JSON.parse(b64decode(apiKey.split('.')[1]));

    return new APIKey(randomNumber, timestamp, payload);
  }
}
