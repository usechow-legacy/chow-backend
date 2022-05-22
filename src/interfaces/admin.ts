export default interface Admin {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  hash: string;
  token: string;
  verified: boolean;
}
