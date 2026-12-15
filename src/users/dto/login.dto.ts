export interface LoginUserDTO {
  email: string;
  password: string;
}

export interface LoginUserRequest {
  user: LoginUserDTO;
}
